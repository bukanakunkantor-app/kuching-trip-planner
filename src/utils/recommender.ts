import {
  DayIndex,
  DisruptionMood,
  LocationState,
  Place,
  ScoredRecommendation,
} from '../types';
import { estimateTravel, formatDistance } from './geo';
import { addMinutes, isPlaceOpen, timeToMinutes } from './time';

interface RecommendOptions {
  places: Place[];
  currentLocation: LocationState;
  day: DayIndex;
  timeStr: string;
  hasMotorbike: boolean;
  mood: DisruptionMood;
  excludePlaceIds?: string[];
  nextAnchorTime?: string; // "HH:mm"
  nextAnchorTitle?: string;
}

export function getSmartRecommendations({
  places,
  currentLocation,
  day,
  timeStr,
  hasMotorbike,
  mood,
  excludePlaceIds = [],
  nextAnchorTime,
  nextAnchorTitle,
}: RecommendOptions): ScoredRecommendation[] {
  const excluded = new Set(excludePlaceIds);
  const nowMin = timeToMinutes(timeStr);
  const anchorMin = nextAnchorTime ? timeToMinutes(nextAnchorTime) : null;

  const candidates = places.filter(
    (p) =>
      p.category !== 'transport' &&
      p.category !== 'akomodasi' &&
      !excluded.has(p.id)
  );

  const scored: ScoredRecommendation[] = [];

  for (const place of candidates) {
    const travel = estimateTravel(
      currentLocation.lat,
      currentLocation.lng,
      place.lat,
      place.lng,
      hasMotorbike
    );
    const openStatus = isPlaceOpen(place, day, timeStr);

    if (mood === 'open_now' && !openStatus.isOpen) continue;

    // Fit check against next fixed anchor
    const finishMin = nowMin + travel.durationMin + place.durationMin;
    const fitsBeforeAnchor = anchorMin === null || anchorMin <= nowMin || finishMin <= anchorMin - 10;
    const estimatedReturnTime = addMinutes(timeStr, travel.durationMin + place.durationMin);

    let score = 50;
    const reasons: string[] = [];

    // Distance & travel time scoring
    if (travel.distanceKm <= 1.2) {
      score += 24;
      reasons.push(`Dekat (${formatDistance(travel.distanceKm)}, ${travel.durationMin} mnt ${travel.mode.toLowerCase()})`);
    } else if (travel.distanceKm <= 3.5) {
      score += 14;
      reasons.push(`${travel.durationMin} mnt via ${travel.mode}${travel.costPerPersonMYR === 0 ? ' (RM 0)' : ` (~RM ${travel.costPerPersonMYR})`}`);
    } else if (travel.distanceKm <= 15) {
      score += hasMotorbike ? 4 : -6;
      if (hasMotorbike) {
        reasons.push(`Motoran ${travel.durationMin} mnt (RM 0 bensin hemat)`);
      } else {
        reasons.push(`${formatDistance(travel.distanceKm)} (~RM ${travel.costPerPersonMYR} Grab)`);
      }
    } else {
      // Very far (like Bengoh Dam when in city)
      score -= 30;
    }

    // Open status scoring
    if (openStatus.isOpen) {
      score += 32;
      if (openStatus.isClosingSoon) {
        score -= 10;
        reasons.push(`Buka, tapi ${openStatus.statusText.toLowerCase()}`);
      } else {
        reasons.push(openStatus.statusText);
      }
    } else if (openStatus.closedAllDay) {
      score -= 70;
    } else {
      score -= 35;
    }

    // Motorbike bonus reason
    if (hasMotorbike && travel.savedVsGrabMYR > 0 && travel.distanceKm <= 18) {
      score += 5;
      reasons.push(`Hemat ~RM ${travel.savedVsGrabMYR}/org dgn motor`);
    }

    // Mood-specific scoring
    switch (mood) {
      case 'rain':
        if (place.isIndoor) {
          score += 35;
          reasons.unshift('Indoor / aman dari hujan');
        } else {
          score -= 40;
        }
        if (place.jompoFriendly >= 4) score += 8;
        break;
      case 'tired':
        score += (place.jompoFriendly - 3) * 14;
        if (place.category === 'relaksasi' || place.category === 'kafe') {
          score += 22;
          reasons.unshift('Cocok buat recharge & santai');
        }
        if (place.isIndoor) score += 10;
        if (place.jompoFriendly <= 2) score -= 25;
        break;
      case 'hungry':
        if (place.category === 'kuliner' || place.category === 'kafe') {
          score += 30;
          reasons.unshift(
            place.halalStatus === 'halal'
              ? 'Kuliner Halal rekomended'
              : place.halalStatus === 'pork_free'
              ? 'Kuliner Pork-Free'
              : 'Kuliner legendaris lokal'
          );
        } else {
          score -= 30;
        }
        break;
      case 'hidden_gem':
        if (place.isHiddenGem) {
          score += 38;
          reasons.unshift('Hidden gem lokal');
        } else {
          score -= 18;
        }
        break;
      case 'instagrammable':
        if (place.isInstagrammable) {
          score += 40;
          reasons.unshift('Spot foto estetik / Instagrammable');
          if (place.costMaxMYR === 0) score += 6;
        } else {
          score -= 22;
        }
        break;
      case 'budget': {
        const avgCost = (place.costMinMYR + place.costMaxMYR) / 2;
        if (avgCost === 0) {
          score += 34;
          reasons.unshift('Gratis tanpa tiket');
        } else if (avgCost <= 20) {
          score += 24;
          reasons.unshift(`Hemat (~RM ${place.costMinMYR}–${place.costMaxMYR})`);
        } else if (avgCost <= 35) {
          score += 10;
        } else {
          score -= 18;
        }
        break;
      }
      case 'open_now':
        if (place.isHiddenGem) score += 6;
        break;
      case 'all':
      default:
        if (place.isHiddenGem) score += 6;
        if (place.jompoFriendly >= 4) score += 5;
        break;
    }

    // Time fit with next anchor
    if (anchorMin !== null && anchorMin > nowMin) {
      if (fitsBeforeAnchor) {
        score += 10;
        if (nextAnchorTitle) {
          reasons.push(`Pas sblm ${nextAnchorTime}`);
        }
      } else {
        score -= 12;
      }
    }

    // Deduplicate & cap reasons
    const uniqueReasons = Array.from(new Set(reasons)).slice(0, 3);

    scored.push({
      place,
      score,
      travel,
      openStatus,
      fitsBeforeAnchor,
      reasons: uniqueReasons,
      estimatedReturnTime,
    });
  }

  return scored.sort((a, b) => b.score - a.score);
}

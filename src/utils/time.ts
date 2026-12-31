import { DayIndex, OpenStatus, Place } from '../types';
import { DAY_META } from '../data/places';

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function addMinutes(timeStr: string, mins: number): string {
  return minutesToTime(timeToMinutes(timeStr) + mins);
}

export function getKuchingNow(): { time: string; weekday: number } {
  const now = new Date();
  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuching',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const weekdayFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kuching',
    weekday: 'short',
  });
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  let time = timeFormatter.format(now);
  if (time.startsWith('24:')) time = '00:' + time.slice(3);

  return {
    time,
    weekday: weekdayMap[weekdayFormatter.format(now)] ?? 5,
  };
}

export function isPlaceOpen(place: Place, day: DayIndex, timeStr: string): OpenStatus {
  const weekday = DAY_META[day].weekday;
  const schedule = place.hours[weekday];

  if (!schedule) {
    return {
      isOpen: false,
      isClosingSoon: false,
      closedAllDay: true,
      statusText: `Tutup hari ${DAY_META[day].dayName}`,
    };
  }

  // 24 hours check
  if (schedule.open === '00:00' && schedule.close === '23:59') {
    return {
      isOpen: true,
      isClosingSoon: false,
      statusText: 'Buka 24 jam',
      minutesUntilClose: 1440,
    };
  }

  const nowMin = timeToMinutes(timeStr);
  const openMin = timeToMinutes(schedule.open);
  let closeMin = timeToMinutes(schedule.close);

  // Handles crossing midnight e.g. 10:00 -> 01:00
  const crossesMidnight = closeMin <= openMin;
  if (crossesMidnight) {
    closeMin += 1440;
  }

  let effectiveNow = nowMin;
  if (crossesMidnight && nowMin < openMin && nowMin < timeToMinutes(schedule.close)) {
    effectiveNow += 1440;
  }

  if (effectiveNow >= openMin && effectiveNow < closeMin) {
    const remaining = closeMin - effectiveNow;
    const isClosingSoon = remaining <= 60;
    return {
      isOpen: true,
      isClosingSoon,
      minutesUntilClose: remaining,
      statusText: isClosingSoon
        ? `Segera tutup (${schedule.close})`
        : `Buka s/d ${schedule.close}`,
    };
  }

  if (nowMin < openMin) {
    return {
      isOpen: false,
      isClosingSoon: false,
      opensAt: schedule.open,
      statusText: `Buka jam ${schedule.open}`,
    };
  }

  return {
    isOpen: false,
    isClosingSoon: false,
    statusText: `Sudah tutup (${schedule.close})`,
  };
}

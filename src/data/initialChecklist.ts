import { ChecklistItem } from '../types';

export const INITIAL_CHECKLIST: ChecklistItem[] = [
  { id: 'ck-paspor', label: 'Paspor asli (masa berlaku > 6 bulan)', category: 'dokumen', checked: false },
  { id: 'ck-mdac', label: 'Isi MDAC (Malaysia Digital Arrival Card, maks H-3)', category: 'dokumen', checked: false },
  { id: 'ck-sim', label: 'SIM aktif untuk sewa motor Hari 1 & 2', category: 'dokumen', checked: false },
  { id: 'ck-ktm', label: 'Kartu mahasiswa aktif (diskon 50% Borneo Cultures Museum)', category: 'dokumen', checked: false },
  { id: 'ck-sandal', label: 'Sandal / sepatu trekking anti-slip (Bengoh Dam)', category: 'bengoh', checked: false },
  { id: 'ck-baju', label: 'Baju ganti & handuk kecil (bilas air terjun)', category: 'bengoh', checked: false },
  { id: 'ck-drybag', label: 'Dry bag / pouch HP anti-air', category: 'bengoh', checked: false },
  { id: 'ck-hujan', label: 'Jas hujan / payung lipat (musim hujan Jan)', category: 'umum', checked: false },
  { id: 'ck-obat', label: 'Obat pribadi, plester & koyo (pasca-trekking)', category: 'umum', checked: false },
  { id: 'ck-colokan', label: 'Adaptor colokan kaki 3 UK (Type G)', category: 'gadget', checked: false },
  { id: 'ck-powerbank', label: 'Powerbank & kabel charger', category: 'gadget', checked: false },
  { id: 'ck-myr', label: 'Uang tunai MYR pecahan kecil (kopitiam & perahu tambang)', category: 'keuangan', checked: false },
  { id: 'ck-ibadah', label: 'Mukena / sajadah travel lipat', category: 'umum', checked: false },
];

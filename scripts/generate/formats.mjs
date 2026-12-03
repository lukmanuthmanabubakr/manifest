const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const KG_TO_LB = 2.20462;

const parts = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
};

export const defaultFormat = {
  date: (iso) => iso,
  money: (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  weight: (kg) => `${kg.toLocaleString('en-US')} kg`,
};

export const shipmentCFormats = {
  invoice: {
    ...defaultFormat,
    date: (iso) => {
      const { y, m, d } = parts(iso);
      return `${String(d).padStart(2, '0')} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
    },
    money: (n) => n.toFixed(2),
  },
  packingList: {
    ...defaultFormat,
    weight: (kg) => `${kg} kg`,
  },
  billOfLading: {
    ...defaultFormat,
    date: (iso) => {
      const { y, m, d } = parts(iso);
      return `${d} ${MONTHS[m - 1]} ${y}`;
    },
    weight: (kg) => `${Math.round(kg * KG_TO_LB).toLocaleString('en-US')} lb`,
  },
};
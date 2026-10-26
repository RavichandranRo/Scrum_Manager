import { SYSTEM_DATA_STORAGE_KEY } from './constants';

export const normalizeSystemData = (raw) => {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[raw.length - 1] || null;
  if (raw[SYSTEM_DATA_STORAGE_KEY]) return raw[SYSTEM_DATA_STORAGE_KEY];
  if (raw.value && typeof raw.value === 'object') return raw.value;
  if (raw.data && typeof raw.data === 'object') return raw.data;
  return raw;
};

export const getSystemDataBackup = (key = 'scrum_system_data_backup') => {
  try {
    const backup = localStorage.getItem(key);
    return backup ? JSON.parse(backup) : null;
  } catch (e) {
    console.warn("Could not read system data backup from localStorage", e);
    return null;
  }
};

export const saveSystemDataBackup = (mergedPayload, key = 'scrum_system_data_backup') => {
  try {
    localStorage.setItem(key, JSON.stringify(mergedPayload));
  } catch (e) {
    console.warn("Could not write system data backup to localStorage", e);
  }
};

export const mergeSystemData = (incoming, current = {}, defaultData = {}) => {
  const inc = incoming || {};
  return {
    ...defaultData,
    ...current,
    ...inc,
    appConfig: {
      ...defaultData.appConfig,
      ...(current?.appConfig || {}),
      ...(inc.appConfig || {})
    }
  };
};

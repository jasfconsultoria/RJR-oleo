const formatLocalCode = (code) => {
  if (code === null || code === undefined || code === '') return '';
  return String(code).padStart(2, '0');
};

export const getCostCenterLocalName = (center) =>
  center?.nome_local?.trim() || center?.nome || '';

export const formatCostCenterCode = (center, parent = null) => {
  const localCode = formatLocalCode(center?.codigo_nivel ?? center?.codigo);
  if (!parent) return localCode;

  const parentCode = formatLocalCode(parent.codigo_nivel ?? parent.codigo);
  return [parentCode, localCode].filter(Boolean).join('.');
};

export const formatCostCenterName = (center, parent = null) => {
  const localName = getCostCenterLocalName(center);
  if (!parent) return localName;

  const parentName = getCostCenterLocalName(parent);
  return [parentName, localName].filter(Boolean).join(' - ');
};

export const formatCostCenterLabel = (center, parent = null) => {
  const code = formatCostCenterCode(center, parent);
  const name = formatCostCenterName(center, parent);
  return [code, name].filter(Boolean).join(' - ');
};

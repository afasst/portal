// ============================================
// actions/index.js - Registro central de todas as ações
// ============================================

import actionRegistry from '../actionRegistry.js';
import { countCompaniesAction, listAllCompaniesAction, findCompanyAction, getCompanyOperationalStatusAction } from './companyActions.js';
import { countWorkersAction, countWorkersByCompanyAction, listAllWorkersAction, findWorkerAction, listWorkersByCompanyAction } from './workerActions.js';
import { listPendingCompaniesAction, getCompanySummaryAction } from './pendencyActions.js';

const allActions = [
  countCompaniesAction,
  listAllCompaniesAction,
  findCompanyAction,
  getCompanyOperationalStatusAction,
  countWorkersAction,
  countWorkersByCompanyAction,
  listAllWorkersAction,
  findWorkerAction,
  listWorkersByCompanyAction,
  listPendingCompaniesAction,
  getCompanySummaryAction
];

allActions.forEach(action => {
  try {
    actionRegistry.registerAction(action);
  } catch (e) {
    console.warn('[Actions] Ação já registrada:', action.name);
  }
});

export { allActions };
export default actionRegistry;
'use client';

import { useMemo } from 'react';
import { useStore } from '../../lib/phones/store';
import { historyByNumber, RechargeStatus, rechargeStatus, sortAlerts, todayIso } from '../../lib/phones/recharges';

/** situação de recarga de todos os números, a partir dos dados já carregados */
export function useRecharges() {
  const { numbers, recharges, alertSettings } = useStore();
  const today = todayIso();
  return useMemo(() => {
    const history = historyByNumber(recharges);
    const statuses = new Map<string, RechargeStatus>();
    for (const n of numbers) {
      const s = rechargeStatus(n, history.get(n.id) ?? [], alertSettings, today);
      if (s) statuses.set(n.id, s);
    }
    const all = [...statuses.values()];
    return {
      today,
      history,
      statuses,
      alerts: sortAlerts(all.filter((s) => s.alert)),
      upcoming: all
        .filter((s) => s.next && !s.alert && s.next.inDays <= 30)
        .sort((a, b) => a.next!.inDays - b.next!.inDays),
    };
  }, [numbers, recharges, alertSettings, today]);
}

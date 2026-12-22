export interface PhoneChip {
  id: string;
  label: string;
  number: string;
  carrier?: string;
}

// Tipos de número que não são um chip físico do aparelho.
export type NumberKind = 'whatsapp' | 'api' | 'esim' | 'fixo';

export const NUMBER_KINDS: { kind: NumberKind; label: string; short: string; hint: string }[] = [
  {
    kind: 'whatsapp',
    label: 'WhatsApp sem chip',
    short: 'Sem chip',
    hint: 'O WhatsApp está logado neste aparelho, mas o chip do número não está nele.',
  },
  {
    kind: 'api',
    label: 'WhatsApp API',
    short: 'API',
    hint: 'Número de WhatsApp API (Cloud API, Z-API, outro provedor). Não existe em chip.',
  },
  { kind: 'esim', label: 'eSIM', short: 'eSIM', hint: 'Chip virtual instalado no próprio aparelho.' },
  { kind: 'fixo', label: 'Fixo', short: 'Fixo', hint: 'Número de telefone fixo (ex.: usado no WhatsApp Business).' },
];

export function kindInfo(kind?: NumberKind) {
  return NUMBER_KINDS.find((k) => k.kind === kind) ?? NUMBER_KINDS[0];
}

// Número do celular que não é um chip físico: WhatsApp sem chip, número de
// API ou eSIM. Também pode ser escolhido como WhatsApp Normal/Business.
export interface ExtraNumber {
  id: string;
  label: string;
  number: string;
  kind?: NumberKind;
  /** provedor do número de API (ex.: Meta Cloud API, Z-API) */
  provider?: string;
}

// Referencia o id de um PhoneChip OU de um ExtraNumber.
export interface WhatsAppAssignments {
  normal?: string;
  business?: string;
}

export interface Phone {
  id: string;
  name: string;
  model: string;
  chips: PhoneChip[];
  extraNumbers: ExtraNumber[];
  whatsapp: WhatsAppAssignments;
  caseColor?: string;
  departmentId?: string;
  createdAt: string;
  updatedAt: string;
}

export type PhoneDraft = Omit<Phone, 'id' | 'createdAt' | 'updatedAt'>;

export interface Department {
  id: string;
  name: string;
}

// Cadastro geral de números (aba Números), independente de estarem num
// celular. Ligado aos aparelhos pelos dígitos.
export type RecordKind = 'chip' | NumberKind;

export interface NumberRecord {
  id: string;
  /** só dígitos, com DDD */
  number: string;
  kind: RecordKind;
  carrier?: string;
  owner?: string;
  plan?: 'pre' | 'pos';
  notes?: string;
  /** não alertar sobre recarga deste número */
  alertsMuted?: boolean;
  /** por que os alertas estão desligados (opcional) */
  mutedReason?: MutedReason;
  createdAt: string;
  updatedAt: string;
}

export type MutedReason = 'old' | 'unused' | 'banned';

export const MUTED_REASONS: { reason: MutedReason; label: string; hint: string }[] = [
  { reason: 'old', label: 'Número antigo', hint: 'Foi substituído, mas continua no cadastro.' },
  { reason: 'unused', label: 'Sem uso', hint: 'Ninguém está usando este número.' },
  { reason: 'banned', label: 'Banido', hint: 'Bloqueado pelo WhatsApp ou pela operadora.' },
];

export type NumberRecordDraft = Omit<NumberRecord, 'id' | 'createdAt' | 'updatedAt'>;

export interface Recharge {
  id: string;
  numberId: string;
  /** AAAA-MM-DD */
  date: string;
  amountCents?: number;
  notes?: string;
  createdBy?: string;
}

export type RechargeDraft = Pick<Recharge, 'numberId' | 'date' | 'amountCents' | 'notes'>;

export type AlertLevel = 'warning' | 'critical';

export interface AlertRule {
  id: string;
  name: string;
  /** dias depois da última recarga */
  days: number;
  level: AlertLevel;
  /** vazio = todas as operadoras */
  carrier?: string;
  enabled: boolean;
}

export interface AlertSettings {
  rules: AlertRule[];
  /** alertar pré-pagos sem nenhuma recarga registrada */
  alertNever: boolean;
}

export interface AppData {
  phones: Phone[];
  departments: Department[];
  numbers: NumberRecord[];
  recharges: Recharge[];
  alertSettings: AlertSettings;
}

export interface AppUser {
  /** login (minúsculo) */
  id: string;
  name: string;
}

import { notFound } from 'next/navigation';
import { ChipShowcase } from '../../../components/numbers/ChipShowcase';

// Página de mostruário pra aprovar visuais novos. Só existe no ambiente de
// desenvolvimento — em produção responde 404.
export default function MostruarioPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <ChipShowcase />;
}

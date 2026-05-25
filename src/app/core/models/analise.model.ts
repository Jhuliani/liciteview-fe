import { Verdict } from './licitacao.model';

export interface Analise {
  licitacaoId: string;
  produtoId: string;
  verdict: Verdict;
  score: number;
  margemPct: number;
  margemMinPct: number;
  custoOperacional: number;
  custoLogistico: number;
  distanciaKm: number;
  analyzedAt: string;
  receitaEstimada?: number;
  precoMinimoUnitario?: number;
  quantidadeEstimada?: number;
  justificativa?: string;
  constaNoEdital?: boolean;
}

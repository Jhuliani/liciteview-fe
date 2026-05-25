import { Component, ChangeDetectionStrategy, Input, inject, signal, computed, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { InputTextModule } from 'primeng/inputtext';
import { Licitacao } from '../../core/models/licitacao.model';
import { Produto } from '../../core/models/produto.model';
import { ProdutoService } from '../../core/services/produto.service';
import { AnaliseService, PIPELINE_STEPS } from '../../core/services/analise.service';

@Component({
  selector: 'lv-viabilidade-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, DropdownModule, ButtonModule, ProgressSpinnerModule, InputTextModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Running -->
    <ng-container *ngIf="running(); else notRunning">
      <div class="card" style="padding: 0;">
        <div style="padding: 48px 32px; max-width: 520px; margin: 0 auto;">
          <div style="text-align: center; margin-bottom: 24px;">
            <p-progressSpinner styleClass="w-3rem h-3rem" strokeWidth="3" animationDuration=".9s"></p-progressSpinner>
            <h2 style="font-size: 16px; font-weight: 700; margin: 16px 0 4px; color: var(--ink);">Analisando edital</h2>
            <p style="font-size: 12.5px; color: var(--ink-3); margin: 0;">Pipeline IA em execução · não feche esta aba</p>
          </div>
          <ol style="list-style: none; padding: 0; margin: 0;">
            <li *ngFor="let s of steps"
                style="display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--border);"
                [style.opacity]="s.index <= step() ? 1 : 0.4">
              <span [style.background]="s.index < step() ? 'var(--green)' : s.index === step() ? 'var(--cyan)' : 'var(--surface-2)'"
                    [style.borderColor]="s.index < step() ? 'var(--green)' : s.index === step() ? 'var(--cyan)' : 'var(--border-strong)'"
                    style="width: 18px; height: 18px; border-radius: 50%; border: 1px solid; display: flex; align-items: center; justify-content: center; color: white; flex-shrink: 0;">
                <i *ngIf="s.index < step()" class="pi pi-check" style="font-size: 10px;"></i>
                <span *ngIf="s.index === step()" style="width: 6px; height: 6px; background: white; border-radius: 50%;"></span>
              </span>
              <span style="font-size: 13px;"
                    [style.color]="s.index < step() ? 'var(--ink-2)' : s.index === step() ? 'var(--ink)' : 'var(--ink-3)'"
                    [style.fontWeight]="s.index === step() ? 600 : 400">
                {{ s.label }}
              </span>
            </li>
          </ol>
        </div>
      </div>
    </ng-container>

    <ng-template #notRunning>
      <!-- Empty (not yet analyzed) -->
      <ng-container *ngIf="!analysis(); else hasAnalysis">
        <div class="card" style="padding: 0;">
          <div style="padding: 48px 32px; text-align: center; max-width: 560px; margin: 0 auto;">
            <div style="width: 56px; height: 56px; margin: 0 auto 18px; border-radius: 50%; background: var(--surface-2); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; color: var(--ink-3);">
              <i class="pi pi-chart-bar" style="font-size: 22px;"></i>
            </div>
            <h2 style="font-size: 18px; font-weight: 700; margin: 0 0 6px; color: var(--ink);">Esta licitação ainda não foi analisada</h2>
            <p style="font-size: 13.5px; color: var(--ink-3); margin: 0 0 24px; line-height: 1.55;">
              A análise cruza dados do edital com seu produto, calcula custo logístico via Tabela ANTT e gera o score de atratividade.
            </p>

            <div *ngIf="erro()" style="margin-bottom: 16px; padding: 12px 16px; background: var(--red-50); border: 1px solid var(--red); border-radius: var(--r-md); font-size: 13px; color: var(--red); text-align: left; display: flex; align-items: flex-start; gap: 10px;">
              <i class="pi pi-exclamation-triangle" style="flex-shrink: 0; margin-top: 1px;"></i>
              <span>{{ erro() }}</span>
            </div>

            <div style="background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-md); padding: 14px; margin-bottom: 20px; text-align: left; display: flex; flex-direction: column; gap: 12px;">
              <div>
                <label class="field__label" style="margin-bottom: 8px; display: block;">Analisar como produto</label>
                <p-dropdown [options]="produtoOptions()" [(ngModel)]="selectedProd" placeholder="Selecione um produto" [style]="{ width: '100%' }" appendTo="body"></p-dropdown>
              </div>

              <div style="font-size: 11.5px; color: var(--ink-3); border-top: 1px solid var(--border); padding-top: 8px;">
                Tempo estimado: ~15s · Resultado fica em cache no PostgreSQL
              </div>
            </div>
            <button pButton type="button" label="Analisar viabilidade" icon="pi pi-sparkles" (click)="start()" [disabled]="!selectedProd || !editalId"></button>
          </div>
        </div>
      </ng-container>

      <!-- Result -->
      <ng-template #hasAnalysis>
        <ng-container *ngIf="analysis() as a">
          <ng-container *ngIf="produtoFor(a.produtoId) as p">
            <div style="margin-bottom: 16px; display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--surface-2); border-radius: var(--r-md);">
              <span style="font-size: 12.5px; color: var(--ink-2); font-weight: 600;">Analisado como:</span>
              <span class="badge badge--cyan">{{ p.nome }}</span>
              <span style="margin-left: auto; font-size: 12px; color: var(--ink-3);">
                Análise gerada em {{ a.analyzedAt | date:'dd/MM/yyyy HH:mm' }}
              </span>
              <button pButton type="button" label="Reanalisar" icon="pi pi-refresh" class="p-button-outlined p-button-sm" (click)="reset()"></button>
            </div>

            <!-- Caso o produto não conste no edital -->
            <div *ngIf="a.constaNoEdital === false" class="card" style="padding: 32px; text-align: center; border: 1px solid var(--red); max-width: 600px; margin: 20px auto;">
              <div style="width: 56px; height: 56px; margin: 0 auto 18px; border-radius: 50%; background: #fef2f2; border: 1px solid var(--red); display: flex; align-items: center; justify-content: center; color: var(--red);">
                <i class="pi pi-exclamation-triangle" style="font-size: 24px;"></i>
              </div>
              <h2 style="font-size: 18px; font-weight: 700; margin: 0 0 10px; color: var(--red);">Produto não consta neste edital</h2>
              <p style="font-size: 13.5px; color: var(--ink-2); line-height: 1.6; margin: 0 auto 24px;">
                {{ a.justificativa }}
              </p>
              <div style="font-size: 12px; color: var(--ink-3); border-top: 1px solid var(--border); padding-top: 16px;">
                Você pode escolher outro produto e tentar a análise novamente.
              </div>
            </div>

            <div class="viability" *ngIf="a.constaNoEdital !== false">
              <!-- Semaphore -->
              <div class="semaphore">
                <div class="semaphore__label">Classificação</div>
                <div class="semaphore__lights">
                  <div class="semaphore__light red" [class.is-on]="a.verdict === 'red'"></div>
                  <div class="semaphore__light amber" [class.is-on]="a.verdict === 'amber'"></div>
                  <div class="semaphore__light green" [class.is-on]="a.verdict === 'green'"></div>
                </div>
                <div class="semaphore__verdict" [ngClass]="a.verdict">{{ verdictLabel(a.verdict) }}</div>
                <div class="semaphore__score">Score de atratividade: <strong>{{ a.score }}</strong>/100</div>

                <div style="margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border); text-align: left;">
                  <div style="font-size: 11.5px; font-weight: 600; color: var(--ink-3); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">Critérios avaliados</div>
                  <div style="margin-bottom: 10px;">
                    <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;"><span style="color: var(--ink-2);">Margem estimada</span><span class="mono" style="color: var(--ink-3); font-weight: 600;">{{ critMargem() }}%</span></div>
                    <div class="bar"><div class="bar__fill" [ngClass]="critMargemColor()" [style.width]="critMargem() + '%'"></div></div>
                  </div>
                  <div style="margin-bottom: 10px;">
                    <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;"><span style="color: var(--ink-2);">Margem vs mínima ({{ a.margemMinPct | number:'1.1-1' }}%)</span><span class="mono" style="color: var(--ink-3); font-weight: 600;">{{ critMargemVsMin() }}%</span></div>
                    <div class="bar"><div class="bar__fill" [ngClass]="critMargemVsMinColor()" [style.width]="critMargemVsMin() + '%'"></div></div>
                  </div>
                  <div style="margin-bottom: 10px;">
                    <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;"><span style="color: var(--ink-2);">Distância logística{{ a.distanciaKm ? ' (' + (a.distanciaKm | number:'1.0-0') + ' km)' : '' }}</span><span class="mono" style="color: var(--ink-3); font-weight: 600;">{{ critDistancia() }}%</span></div>
                    <div class="bar"><div class="bar__fill" [ngClass]="critDistanciaColor()" [style.width]="critDistancia() + '%'"></div></div>
                  </div>
                </div>
              </div>

              <!-- Metrics -->
              <div>
                <div class="metric-grid">
                  <div class="metric">
                    <div class="metric__label">Margem estimada</div>
                    <div class="metric__value" [style.color]="a.margemPct >= 0 ? 'var(--green)' : 'var(--red)'">
                      {{ a.margemPct >= 0 ? '+' : '' }}{{ a.margemPct | number:'1.1-1' }}%
                    </div>
                    <div class="metric__delta" [ngClass]="a.margemPct >= 0 ? 'up' : 'down'">
                      {{ ((a.receitaEstimada ?? licitacao.valor ?? 0) * a.margemPct / 100) | currency:'BRL':'symbol':'1.0-0':'pt-BR' }}
                    </div>
                  </div>
                  <div class="metric">
                    <div class="metric__label">Custo operacional</div>
                    <div class="metric__value">{{ a.custoOperacional | currency:'BRL':'symbol':'1.0-0':'pt-BR' }}</div>
                    <div class="metric__delta">Produção + impostos {{ p.impostos }}%</div>
                  </div>
                  <div class="metric">
                    <div class="metric__label">Custo logístico</div>
                    <div class="metric__value">{{ a.custoLogistico | currency:'BRL':'symbol':'1.0-0':'pt-BR' }}</div>
                    <div class="metric__delta">{{ p.cep }} → {{ licitacao.uf }} · Tabela ANTT</div>
                  </div>
                </div>

                <!-- Banner preço mínimo (edital sem valor estimado) -->
                <div *ngIf="a.precoMinimoUnitario" style="margin-bottom: 12px; padding: 14px 16px; background: #fffbeb; border: 1px solid var(--amber); border-radius: var(--r-md); display: flex; align-items: flex-start; gap: 12px;">
                  <i class="pi pi-info-circle" style="color: var(--amber); font-size: 18px; flex-shrink: 0; margin-top: 1px;"></i>
                  <div>
                    <div style="font-weight: 700; font-size: 13px; color: var(--ink); margin-bottom: 4px;">Edital sem valor estimado</div>
                    <div style="font-size: 12.5px; color: var(--ink-2); line-height: 1.5;">
                      Quantidade extraída: <strong>{{ a.quantidadeEstimada }} unidades</strong> ·
                      Para cobrir todos os custos com sua margem mínima de <strong>{{ a.margemMinPct | number:'1.1-1' }}%</strong>,
                      você precisa cobrar pelo menos
                      <span style="font-size: 15px; font-weight: 700; color: var(--amber);">{{ a.precoMinimoUnitario | currency:'BRL':'symbol':'1.2-2':'pt-BR' }}/un</span>
                    </div>
                  </div>
                </div>

                <div class="card">
                  <div class="card__header"><i class="pi pi-chart-bar"></i><h3 class="card__title">Análise contextual</h3></div>
                  <div class="card__body">
                    <ng-container *ngIf="justParts(a.justificativa) as parts">
                      <div *ngIf="parts.item" style="font-size: 12.5px; color: var(--ink-3); background: var(--surface-2); border-radius: var(--r-sm); padding: 8px 10px; margin-bottom: 10px; border-left: 3px solid var(--cyan);">
                        <i class="pi pi-search" style="margin-right: 6px;"></i>{{ parts.item }}
                      </div>
                      <p style="font-size: 13.5px; color: var(--ink-2); margin: 0; line-height: 1.6;">{{ parts.result }}</p>
                    </ng-container>
                    <p *ngIf="!a.justificativa" style="font-size: 13.5px; color: var(--ink-2); margin: 0; line-height: 1.6;">
                      {{ a.verdict === 'green' ? 'Margem positiva. Recomenda-se prosseguir com a proposta.' : a.verdict === 'amber' ? 'Margem apertada. Avalie risco vs benefício antes de submeter proposta.' : 'Prejuízo estimado considerando custo operacional + frete. Não recomendamos participar desta licitação no formato atual.' }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </ng-container>
        </ng-container>
      </ng-template>
    </ng-template>
  `,
})
export class ViabilidadeTabComponent implements OnDestroy, OnInit {
  private readonly produtoSvc = inject(ProdutoService);
  private readonly analiseSvc = inject(AnaliseService);

  @Input({ required: true }) licitacao!: Licitacao;
  @Input() editalId: string | null = null;

  readonly steps   = PIPELINE_STEPS;
  readonly produtos = this.produtoSvc.produtos;
  readonly produtoOptions = computed(() =>
    this.produtos().map((p: Produto) => ({ label: p.nome, value: p.id }))
  );
  readonly running = signal(false);
  readonly step    = signal(0);
  readonly erro    = signal('');

  selectedProd: string = this.produtos()[0]?.id ?? '';
  valorReferencia: number | null = null;

  private _stepTimer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    if (this.licitacao && this.licitacao.valor) {
      this.valorReferencia = this.licitacao.valor;
    }
  }

  ngOnDestroy(): void {
    if (this._stepTimer) clearInterval(this._stepTimer);
  }

  analysis() {
    return this.analiseSvc.get(this.licitacao.id);
  }

  produtoFor(id: string): Produto | undefined {
    return this.produtos().find((p: Produto) => p.id === id);
  }

  start(): void {
    if (!this.selectedProd || !this.editalId) return;
    this.running.set(true);
    this.step.set(0);
    this.erro.set('');

    // Avança steps visualmente enquanto o backend calcula
    this._stepTimer = setInterval(() => {
      this.step.update((s: number) => Math.min(s + 1, PIPELINE_STEPS.length - 1));
    }, 500);

    this.analiseSvc.analisar(
      this.editalId,
      this.selectedProd,
      this.licitacao.id,
      this.valorReferencia ? Number(this.valorReferencia) : undefined
    ).subscribe({
      next: () => {
        clearInterval(this._stepTimer);
        this.step.set(PIPELINE_STEPS.length);
        this.running.set(false);
      },
      error: (e: import('@angular/common/http').HttpErrorResponse) => {
        clearInterval(this._stepTimer);
        const msg = e.error?.detail
          ?? (e.status === 422 ? 'Este edital não tem valor estimado — informe o valor do item ou lote para calcular a viabilidade.' : 'Erro ao calcular viabilidade.');
        this.erro.set(msg);
        this.running.set(false);
      },
    });
  }

  reset(): void {
    this.analiseSvc.clear(this.licitacao.id);
  }

  verdictLabel(v: 'green' | 'amber' | 'red'): string {
    return v === 'green' ? 'Vale a pena' : v === 'amber' ? 'Atenção' : 'Não recomendado';
  }

  justParts(just: string | undefined): { item: string; result: string } {
    if (!just) return { item: '', result: '' };
    const sep = ' — ';
    const idx = just.indexOf(sep);
    if (idx === -1) return { item: '', result: just };
    return { item: just.slice(0, idx), result: just.slice(idx + sep.length) };
  }

  critMargem(): number {
    const a = this.analysis();
    if (!a) return 0;
    return a.margemPct > 0 ? 70 + a.margemPct : 30;
  }

  critMargemColor(): string {
    const a = this.analysis();
    if (!a) return 'amber';
    return a.margemPct > 15 ? 'green' : a.margemPct > 0 ? 'amber' : 'red';
  }

  critMargemVsMin(): number {
    const a = this.analysis();
    if (!a || !a.margemMinPct) return 0;
    return Math.min(100, Math.max(0, Math.round((a.margemPct / a.margemMinPct) * 100)));
  }

  critMargemVsMinColor(): string {
    const pct = this.critMargemVsMin();
    return pct >= 100 ? 'green' : pct >= 60 ? 'amber' : 'red';
  }

  critDistancia(): number {
    const a = this.analysis();
    if (!a) return 50;
    if (!a.distanciaKm) return 90;
    return Math.max(0, Math.round(100 - (a.distanciaKm / 2500) * 100));
  }

  critDistanciaColor(): string {
    const pct = this.critDistancia();
    return pct >= 60 ? 'green' : pct >= 30 ? 'amber' : 'red';
  }
}

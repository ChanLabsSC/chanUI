<script lang="ts">
  import { RefreshCw } from '@lucide/svelte';
  import { t } from '../i18n';

  type Props = {
    /** Modules du code QR (true = carré foncé), produits par l'app avec l'encodeur de son choix. */
    matrix: boolean[][];
    /** Code à taper si l'appareil ne peut pas scanner, ex. « 482 913 ». */
    code: string;
    /** Durée de validité en secondes ; repart à chaque nouveau code. */
    expiresIn?: number;
    onrenew?: () => void;
    /** Texte au-dessus, ex. « Scanne ce code avec l'app Chanbeep ». */
    instructions?: string;
  };

  let { matrix, code, expiresIn = 300, onrenew, instructions }: Props = $props();
  let remaining = $state(0);

  $effect(() => {
    // Nouveau code : le compte à rebours repart.
    void code;
    remaining = expiresIn;
    const timer = setInterval(() => (remaining = Math.max(0, remaining - 1)), 1000);
    return () => clearInterval(timer);
  });

  const expired = $derived(remaining <= 0);
  const size = $derived(matrix.length + 8);
  const path = $derived(
    matrix.flatMap((row, y) => row.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join(''),
  );
  const clock = $derived(`${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`);
</script>

<div class="chanui-qr" class:expired>
  {#if instructions}<p class="instructions">{instructions}</p>{/if}
  <div class="frame">
    <!-- Toujours foncé sur blanc, même en thème sombre : les lecteurs de QR l'exigent. -->
    <svg viewBox="0 0 {size} {size}" role="img" aria-label={t('qrCode')} shape-rendering="crispEdges">
      <rect width={size} height={size} fill="#FFFFFF" />
      <path d={path} fill="#2A2622" />
    </svg>
    {#if expired}
      <div class="veil">
        <span>{t('pairingExpired')}</span>
        {#if onrenew}
          <button type="button" onclick={onrenew}><RefreshCw size={16} aria-hidden="true" />{t('pairingRenew')}</button>
        {/if}
      </div>
    {/if}
  </div>
  <p class="label">{t('pairingCode')}</p>
  <p class="code">{code}</p>
  <p class="timer" role="timer" aria-live="off">{expired ? t('pairingExpired') : t('pairingExpires', { time: clock })}</p>
</div>

<style>
  .chanui-qr {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .instructions {
    margin: 0 0 var(--chanui-space-16);
    max-width: 300px;
    color: var(--chanui-color-text-muted);
  }
  .frame {
    position: relative;
    width: 216px;
    height: 216px;
    padding: 8px;
    border: 1px solid var(--chanui-color-border);
    border-radius: var(--chanui-radius-card);
    background: #ffffff;
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
    transition: opacity var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft), filter var(--chanui-motion-duration-base) var(--chanui-motion-easing-soft);
  }
  .expired svg {
    opacity: 0.25;
    filter: blur(2px);
  }
  .veil {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--chanui-space-12);
    color: #2a2622;
    font: var(--chanui-typography-body-bold);
  }
  .veil button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: var(--chanui-size-control-m);
    padding: 0 18px;
    border: 0;
    border-radius: var(--chanui-radius-pill);
    background: var(--chanui-color-accent);
    color: var(--chanui-color-on-accent);
    font: var(--chanui-typography-label);
    font-weight: var(--chanui-font-weight-bold);
    cursor: pointer;
  }
  .veil button:focus-visible {
    outline: none;
    box-shadow: var(--chanui-focus-ring);
  }
  .label {
    margin: var(--chanui-space-16) 0 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
  }
  .code {
    margin: 2px 0 0;
    font: var(--chanui-typography-mono);
    font-size: 26px;
    font-weight: var(--chanui-font-weight-bold);
    letter-spacing: 0.18em;
  }
  .timer {
    margin: 4px 0 0;
    font: var(--chanui-typography-small);
    color: var(--chanui-color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .expired .timer {
    color: var(--chanui-color-warning-text);
  }
</style>

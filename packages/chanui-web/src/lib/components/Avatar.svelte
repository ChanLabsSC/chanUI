<script lang="ts">
  type Props = {
    /** Nom complet : sert d'initiale et de texte alternatif. */
    name: string;
    src?: string;
    size?: 's' | 'm' | 'l';
    /** Décoratif quand le nom est déjà écrit à côté. */
    decorative?: boolean;
  };

  let { name, src, size = 'm', decorative = false }: Props = $props();
  const initial = $derived(name.trim().charAt(0).toUpperCase());
</script>

<span class="chanui-avatar {size}" role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : name}
  aria-hidden={decorative || undefined}>
  {#if src}<img {src} alt="" />{:else}{initial}{/if}
</span>

<style>
  .chanui-avatar {
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: var(--chanui-color-active);
    color: var(--chanui-color-text);
    font: var(--chanui-font-weight-bold) 16px/1 var(--chanui-font-family-sans);
  }
  .s { width: 32px; height: 32px; font-size: 12px; }
  .l { width: 56px; height: 56px; font-size: 22px; }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>

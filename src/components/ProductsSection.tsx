import { ArrowRight, GraduationCap, Notebook, Timer } from 'lucide-react';
import { PRODUCTS, type DraftProduct, type ProductId } from '../data/draftContent';
import { useRevealOnce } from '../hooks/useRevealOnce';

function ProductIcon({ id }: { id: ProductId }) {
  const iconClass = 'h-[1.125rem] w-[1.125rem] stroke-[1.75]';
  switch (id) {
    case 'ft':
      return <Timer className={iconClass} aria-hidden="true" />;
    case 'et':
      return <GraduationCap className={iconClass} aria-hidden="true" />;
    case 'notebook':
      return <Notebook className={iconClass} aria-hidden="true" />;
  }
}

function ProductCard({ product }: { product: DraftProduct }) {
  return (
    <a
      href={product.href}
      className="group flex cursor-pointer flex-col justify-between rounded-xl border border-zinc-900/[0.08] bg-white/75 px-6 py-7 backdrop-blur-sm transition-[transform,background-color,border-color,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[3px] hover:border-zinc-900/[0.18] hover:bg-white/95 active:translate-y-0 active:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f8f7] dark:border-white/[0.08] dark:bg-zinc-900/60 dark:hover:border-white/[0.18] dark:hover:bg-zinc-900/88 dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#0e0e10]"
    >
      <div>
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-900/[0.07] bg-zinc-100/75 text-zinc-800 transition-[background-color,border-color,color] duration-200 group-hover:border-zinc-900/[0.14] group-hover:text-zinc-950 dark:border-white/[0.08] dark:bg-zinc-800/65 dark:text-zinc-200 dark:group-hover:border-white/[0.15] dark:group-hover:text-white">
          <ProductIcon id={product.id} />
        </div>

        <div className="mt-6">
          <h3 className="font-display text-xl font-semibold tracking-[-0.015em] text-zinc-950 transition-colors duration-200 dark:text-zinc-50">
            {product.shortName}
          </h3>
          <p className="mt-1 text-sm font-medium text-zinc-500 transition-colors duration-200 dark:text-zinc-400">
            {product.displayLabel}
          </p>
        </div>

        <p className="mt-4 text-sm leading-[1.65] text-zinc-600 transition-colors duration-200 dark:text-zinc-400">
          {product.description}
        </p>
      </div>

      <div className="mt-7 border-t border-zinc-900/[0.06] pt-5 transition-colors duration-200 dark:border-white/[0.07]">
        <p className="text-xs tracking-[0.005em] text-zinc-500 transition-colors duration-200 dark:text-zinc-400">
          {product.features.join(' · ')}
        </p>

        <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap text-[#1d4ed8] transition-colors duration-200 group-hover:text-[#1e40af] dark:text-[#60a5fa] dark:group-hover:text-[#93c5fd]">
          <span>{product.ctaLabel}</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-[3px]"
            aria-hidden="true"
          />
        </span>
      </div>
    </a>
  );
}

export function ProductsSection() {
  const { ref, visible } = useRevealOnce<HTMLDivElement>();

  return (
    <section
      id="products"
      className="scroll-mt-16 border-t border-zinc-900/[0.07] px-6 py-20 transition-colors duration-200 sm:py-28 dark:border-white/[0.08]"
    >
      <div
        ref={ref}
        className={`draft-reveal mx-auto max-w-5xl ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'
        }`}
      >
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-balance text-2xl font-semibold tracking-[-0.022em] text-zinc-950 transition-colors duration-200 sm:text-3xl dark:text-zinc-50">
            Everything you need. Nothing you don't.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-zinc-600 transition-colors duration-200 dark:text-zinc-400">
            Three tools, one purpose: helping you work better.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PRODUCTS.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

import { getImageProps } from 'next/image';

interface AppScreenProps {
  /** Screenshot pair in public/app, saved as <name>-light.png and <name>-dark.png */
  name: string;
  alt: string;
  sizes: string;
  /** Load right away. Only for the screen at the top of the page. */
  eager?: boolean;
  className?: string;
}

/** Real app screen in a phone frame. Follows the visitor's light or dark mode. */
export default function AppScreen({ name, alt, sizes, eager, className = '' }: AppScreenProps) {
  const shared = {
    alt,
    sizes,
    width: 780,
    height: 1688,
    loading: eager ? ('eager' as const) : ('lazy' as const),
    fetchPriority: eager ? ('high' as const) : undefined,
  };
  const { props: dark } = getImageProps({ ...shared, src: `/app/${name}-dark.png` });
  const { props: light } = getImageProps({ ...shared, src: `/app/${name}-light.png` });

  return (
    <div className={`rounded-[2.75rem] border border-border-strong bg-raised p-2.5 ${className}`}>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={dark.srcSet} sizes={sizes} />
        <img {...light} className="block w-full h-auto rounded-[2.1rem]" />
      </picture>
    </div>
  );
}

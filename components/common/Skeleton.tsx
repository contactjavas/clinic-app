export function Skeleton(props: { class?: string }) {
  return (
    <div
      data-component="Skeleton"
      class={`animate-pulse bg-input rounded-2xl ${props.class ?? 'h-6 w-full'}`}
    />
  );
}

export default Skeleton;

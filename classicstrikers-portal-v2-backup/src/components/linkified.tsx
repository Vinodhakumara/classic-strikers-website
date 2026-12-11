const URL_PATTERN = /(https?:\/\/[^\s<>"]+)/g;
const TRAILING = /[.,;:!?)\]]+$/;

export function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_PATTERN).map((part, index) => {
        if (index % 2 === 0) return part;
        const tail = TRAILING.exec(part)?.[0] ?? "";
        const href = tail ? part.slice(0, -tail.length) : part;
        return (
          <span key={index}>
            <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium break-all underline underline-offset-4">
              {href}
            </a>
            {tail}
          </span>
        );
      })}
    </>
  );
}

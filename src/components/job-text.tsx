import { htmlToBlocks } from "@/lib/parse/blocks";

export function JobText({ html }: { html: string }) {
  const blocks = htmlToBlocks(html);
  if (blocks.length === 0) return <p>This post has no text. Open the original post to read it.</p>;

  return (
    <div className="max-w-2xl space-y-3 break-words">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <h3 key={index} className="pt-3 text-lg font-semibold">
              {block.text}
            </h3>
          );
        }
        if (block.type === "paragraph") return <p key={index}>{block.text}</p>;
        return (
          <ul key={index} className="list-disc space-y-1 pl-5">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

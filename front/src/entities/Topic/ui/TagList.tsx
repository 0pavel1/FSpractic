import { Tag } from "lucide-react";

type TagListProps = {
  tags: string[];
};

export const TagList = ({ tags }: TagListProps) => {
  if (!tags || tags.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Tag className="h-4 w-4 text-stone-400" />
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-block rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600"
        >
          {tag}
        </span>
      ))}
    </div>
  );
};

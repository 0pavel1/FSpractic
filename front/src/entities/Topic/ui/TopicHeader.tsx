import { CardTitle } from "@/shared/ui";

type TopicHeaderProps = {
  title: string;
};

export const TopicHeader = ({ title }: TopicHeaderProps) => {
  return <CardTitle className="text-xl">{title}</CardTitle>;
};

import { createContext, useContext } from "react";

// Create the context
interface MeetingViewContextType {
  highlightedSegmentId: string | null;
  setHighlightedSegmentId: (id: string | null) => void;
  canEdit: boolean;
}

export const MeetingViewContext = createContext<MeetingViewContextType | null>(
  null,
);

export const useMeetingView = () => {
  const context = useContext(MeetingViewContext);
  if (!context) {
    throw new Error(
      "useMeetingView must be used within MeetingDetailsPage's context provider",
    );
  }
  return context;
};

import { TopicFeed } from "@/widgets/TopicFeed";
import { useParams, useLocation } from "react-router-dom";
import {
  useMeetingDetailsQuery,
  usePublicMeetingDetailsQuery,
} from "@/entities/Meeting";
import { LoaderCircle, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";
import { TranscriptionView } from "@/widgets/TranscriptionView/TranscriptionView";
import { useState, useEffect, useRef } from "react";
import { MeetingActions } from "@/widgets/MeetingActions";
import { MeetingViewContext } from "./context";
import { useAudio } from "@/app/providers";
import { useAuth } from "@/app/providers/useAuth";
import { Helmet } from "react-helmet-async";

export const MeetingDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: isAuthLoading } = useAuth();
  const location = useLocation();
  const canonicalUrl = `${window.location.origin}${location.pathname}`;

  // 1. Сначала пробуем получить данные как авторизованный пользователь (если есть токен)
  const {
    data: authMeeting,
    isLoading: authLoading,
    isError: authError,
  } = useMeetingDetailsQuery(id, {
    enabled: !!id && !!user,
    retry: false,
  });

  // 2. Если мы не авторизованы ИЛИ запрос для авторизованных упал (например, 403/404),
  // пробуем публичный эндпоинт
  const shouldTryPublic = !!id && (!user || authError);

  const {
    data: publicMeeting,
    isLoading: publicLoading,
    isError: publicError,
  } = usePublicMeetingDetailsQuery(id, {
    enabled: shouldTryPublic,
  });

  const meeting = authMeeting || publicMeeting;
  const isLoading =
    isAuthLoading || authLoading || (shouldTryPublic && publicLoading);
  const isError = authError && publicError;

  const isOwner = !!user && !!meeting && meeting.userId === user.id;
  const isAdmin = user?.role === "admin";
  const canEdit = isAdmin || isOwner;

  const [highlightedSegmentId, setHighlightedSegmentId] = useState<
    string | null
  >(null);
  const { setAudioSrc, showPlayer, hidePlayer, resetPlayer } = useAudio();
  const lastLoadedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (meeting?.audioUrl) {
      const currentUrl = meeting.audioUrl;
      const currentPath = currentUrl.split("?")[0];
      const lastPath = lastLoadedUrlRef.current?.split("?")[0];

      if (currentPath !== lastPath) {
        setAudioSrc(currentUrl);
        lastLoadedUrlRef.current = currentUrl;
      }
    }
    showPlayer();
    return () => {
      hidePlayer();
    };
  }, [meeting?.audioUrl, setAudioSrc, showPlayer, hidePlayer]);

  useEffect(() => {
    return () => {
      resetPlayer();
      lastLoadedUrlRef.current = null;
    };
  }, [id, resetPlayer]);
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <LoaderCircle className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !meeting) {
    return (
      <div className="flex-1 flex flex-col gap-4 items-center justify-center p-8 text-destructive">
        <AlertTriangle className="h-12 w-12" />
        <h1 className="text-2xl font-bold">Meeting not found</h1>
        <p>The requested meeting either does not exist or failed to load.</p>
      </div>
    );
  }

  const formattedDate = new Date(meeting.createdAt).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );

  // Structured Data (JSON-LD)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: meeting.title,
    startDate: meeting.createdAt,
    description:
      meeting.summary ||
      `Transcription and analysis of meeting: ${meeting.title}`,
    organizer: {
      "@type": "Organization",
      name: "AI Meeting Assistant",
    },
  };

  return (
    <MeetingViewContext.Provider
      value={{ highlightedSegmentId, setHighlightedSegmentId, canEdit }}
    >
      <Helmet>
        <title>{`${meeting.title} | AI Meeting Assistant`}</title>
        <meta
          name="description"
          content={
            meeting.summary ||
            `View the transcription and summary of ${meeting.title}`
          }
        />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={meeting.title} />
        <meta
          property="og:description"
          content={meeting.summary || "Transcription and analysis"}
        />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>
      <div className="flex-1 p-4 md:p-8 space-y-8">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight break-words">
              {meeting.title}
            </h1>
            <p className="text-foreground/60 mt-1">
              Meeting held on {formattedDate}
            </p>
          </div>
          <MeetingActions meeting={meeting} isOwner={canEdit} />
        </header>

        {meeting.summary && (
          <Card>
            <CardHeader>
              <CardTitle>Executive Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-card-foreground/80">{meeting.summary}</p>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3">
            <TopicFeed meetingId={meeting.id} topics={meeting.topics || []} />
          </div>
          <div className="lg:col-span-2">
            <TranscriptionView
              transcript={meeting.transcript || []}
              participants={meeting.participants || []}
            />
          </div>
        </div>
      </div>
    </MeetingViewContext.Provider>
  );
};

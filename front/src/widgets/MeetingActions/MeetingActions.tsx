import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  Input,
  Label,
  DialogTrigger,
  Switch,
} from "@/shared/ui";
import {
  Share,
  Download,
  Trash2,
  LoaderCircle,
  FileText,
  FileAudio,
  Copy,
  Link2Off,
} from "lucide-react";
import { useDeleteMeetingMutation } from "@/entities/Meeting";
import { type Meeting } from "@/entities/Meeting";
import { useState } from "react";
import { toggleSharing } from "@/shared/api";
import { useRBAC } from "@/shared/lib/rbac";

type MeetingActionsProps = {
  meeting: Meeting;
  isOwner?: boolean;
};

export const MeetingActions = ({
  meeting,
  isOwner = false,
}: MeetingActionsProps) => {
  const { mutate: deleteMeeting, isPending } = useDeleteMeetingMutation();
  const { hasPermission } = useRBAC();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const [isPublic, setIsPublic] = useState(meeting.isPublic ?? false);
  const [isToggling, setIsToggling] = useState(false);

  const shareUrl = `${window.location.origin}/share/${meeting.id}`;

  // Показываем Share и Delete только если пользователь owner или admin
  const canEdit = isOwner || hasPermission("meeting:update:any");

  const handleDelete = () => {
    deleteMeeting(meeting.id);
    setIsDeleteOpen(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handleToggleSharing = async () => {
    if (!hasPermission("meeting:share")) return;

    setIsToggling(true);
    try {
      await toggleSharing(meeting.id, !isPublic);
      setIsPublic(!isPublic);
    } catch (error) {
      console.error("Failed to toggle sharing:", error);
    } finally {
      setIsToggling(false);
    }
  };

  const handleDownloadTranscript = () => {
    const transcript = meeting.transcript || [];
    const formattedTranscript = transcript
      .map((segment) => `[${segment.speakerId}]: ${segment.text}`)
      .join("\n\n");

    const blob = new Blob([formattedTranscript], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${meeting.title}_transcript.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex items-center gap-2">
      {canEdit && (
        <Dialog open={isShareOpen} onOpenChange={setIsShareOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Share className="h-4 w-4 mr-2" />
              Share
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Share Meeting Analysis</DialogTitle>
              <DialogDescription>
                Anyone with this link will be able to view the analysis.
              </DialogDescription>
            </DialogHeader>

            {/* Sharing Toggle */}
            {hasPermission("meeting:share") && (
              <div className="flex items-center justify-between space-x-2 py-2">
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {isPublic ? "Sharing is ON" : "Sharing is OFF"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {isPublic
                      ? "Click to turn off sharing"
                      : "Click to enable public sharing"}
                  </p>
                </div>
                <Switch
                  checked={isPublic}
                  onCheckedChange={handleToggleSharing}
                  disabled={isToggling}
                />
              </div>
            )}

            {/* Share Link */}
            {isPublic && (
              <div className="flex items-center space-x-2">
                <div className="grid flex-1 gap-2">
                  <Label htmlFor="link" className="sr-only">
                    Link
                  </Label>
                  <Input id="link" defaultValue={shareUrl} readOnly />
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="px-3"
                  onClick={handleCopy}
                >
                  <span className="sr-only">Copy</span>
                  {hasCopied ? "Copied!" : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            )}

            {!isPublic && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Link2Off className="h-4 w-4" />
                <span>Enable sharing to get a shareable link</span>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      {canEdit && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={handleDownloadTranscript}>
              <FileText className="h-4 w-4 mr-2" />
              Transcript (.txt)
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={meeting.audioUrl}>
                <FileAudio className="h-4 w-4 mr-2" />
                Audio (.mp3)
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {canEdit && (
        <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" size="sm">
              {isPending ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Are you absolutely sure?</DialogTitle>
              <DialogDescription>
                This action cannot be undone. This will permanently delete the
                meeting analysis.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isPending}
              >
                {isPending && (
                  <LoaderCircle className="h-4 w-4 animate-spin mr-2" />
                )}
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

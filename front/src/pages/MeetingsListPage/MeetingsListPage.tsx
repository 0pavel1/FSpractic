import {
  Podcast,
  Search,
  LoaderCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui";
import { Link, useSearchParams } from "react-router-dom";
import { useMeetingsQuery } from "@/entities/Meeting";
import { cn } from "@/shared/lib/utils";
import { Helmet } from "react-helmet-async";

export const MeetingsListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parseInt(searchParams.get("page") || "1");
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const limit = 10;
  const skip = (page - 1) * limit;

  const { data, isLoading, isError } = useMeetingsQuery({
    skip,
    limit,
    search,
    status: status === "all" ? "" : status,
  });

  const handleSearch = (val: string) => {
    setSearchParams((prev) => {
      if (val) prev.set("search", val);
      else prev.delete("search");
      prev.set("page", "1");
      return prev;
    });
  };

  const handleStatusChange = (val: string) => {
    setSearchParams((prev) => {
      if (val && val !== "all") prev.set("status", val);
      else prev.delete("status");
      prev.set("page", "1");
      return prev;
    });
  };

  const handlePageChange = (newPage: number) => {
    setSearchParams((prev) => {
      prev.set("page", newPage.toString());
      return prev;
    });
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <LoaderCircle className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-destructive p-8">
        <AlertTriangle className="h-12 w-12 mb-4" />
        <h2 className="text-xl font-bold">Failed to load meetings</h2>
        <Button
          onClick={() => window.location.reload()}
          variant="outline"
          className="mt-4"
        >
          Try Again
        </Button>
      </div>
    );
  }

  const totalPages = Math.ceil((data?.total || 0) / limit);

  return (
    <div className="flex-1 p-4 md:p-8 space-y-6">
      <Helmet>
        <title>Your Meetings | AI Meeting Assistant</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Meetings</h1>
          <p className="text-muted-foreground">
            Manage and analyze your conversation history.
          </p>
        </div>
        <Link to="/meetings/new">
          <Button>Create New Analysis</Button>
        </Link>
      </header>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search meetings..."
            className="pl-9"
            defaultValue={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <Select value={status || "all"} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="PROCESSING">Processing</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="FAILED">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4">
        {data?.items.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-lg">
            <Podcast className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">No meetings found</h3>
            <p className="text-muted-foreground">
              Try adjusting your filters or create a new meeting.
            </p>
          </div>
        ) : (
          data?.items.map((meeting) => (
            <Link key={meeting.id} to={`/meetings/${meeting.id}`}>
              <Card className="hover:border-primary/50 transition-colors">
                <CardHeader className="p-4 flex flex-row items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{meeting.title}</CardTitle>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>
                        {new Date(meeting.createdAt).toLocaleDateString()}
                      </span>
                      <span>•</span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-xs font-medium uppercase",
                          {
                            "bg-green-100 text-green-700":
                              meeting.status === "COMPLETED",
                            "bg-blue-100 text-blue-700":
                              meeting.status === "PROCESSING",
                            "bg-amber-100 text-amber-700":
                              meeting.status === "PENDING",
                            "bg-red-100 text-red-700":
                              meeting.status === "FAILED",
                          },
                        )}
                      >
                        {meeting.status}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </CardHeader>
              </Card>
            </Link>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Prev
          </Button>
          <div className="text-sm font-medium">
            Page {page} of {totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
          >
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
};

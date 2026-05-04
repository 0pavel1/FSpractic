import { useAuth } from "@/app/providers/useAuth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Label } from "@/shared/ui/Label";

export const SettingsPage = () => {
  const { user } = useAuth();

  return (
    <div className="flex-1 p-4 md:p-8 space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">
          Settings
        </h1>
        <p className="text-stone-500 mt-1">
          Manage your account and application settings.
        </p>
      </header>

      <div className="space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>
              This is your public display name and email address.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={user?.name ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user?.email} disabled />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>
              Customize the look and feel of the application.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* In a real app, this would be a functional switch */}
            <div className="flex items-center justify-between rounded-lg border bg-stone-100 p-4">
              <div className="space-y-0.5">
                <Label htmlFor="dark-mode" className="text-stone-800">
                  Light Mode
                </Label>
                <CardDescription>
                  Enjoy the clean and bright interface.
                </CardDescription>
              </div>
              {/* Placeholder for a Switch component */}
              <div className="h-8 w-14 rounded-full bg-accent p-1 flex items-center cursor-not-allowed">
                <div className="h-6 w-6 rounded-full bg-white transform translate-x-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

import { createFileRoute } from "@tanstack/react-router";
import { Search, Trash2, Pencil, Shield } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/dashboard-ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/dashboard/settings")({
  head: () => ({ meta: [{ title: "Settings — Nova AI" }] }),
  component: SettingsPage,
});

const initialUsers = [
  { id: 1, name: "Ava Chen", email: "ava@nova.ai", role: "Admin" },
  { id: 2, name: "Marcus Reed", email: "marcus@nova.ai", role: "Agent" },
  { id: 3, name: "Priya Nair", email: "priya@nova.ai", role: "Agent" },
  { id: 4, name: "Tom Diaz", email: "tom@nova.ai", role: "Viewer" },
];

function SettingsPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState(initialUsers);
  const [q, setQ] = useState("");

  const filtered = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile, team and platform configuration." />

      <Tabs defaultValue="profile">
        <TabsList className="glass mb-5">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="platform">Platform</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Panel className="max-w-xl space-y-4">
            <div className="space-y-2">
              <Label>Username</Label>
              <Input defaultValue={user?.username ?? "guest"} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input defaultValue={user?.email ?? "guest@nova.ai"} />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-secondary/50 p-3">
              <div>
                <p className="text-sm font-medium">Email notifications</p>
                <p className="text-xs text-muted-foreground">Get notified about new conversations.</p>
              </div>
              <Switch defaultChecked />
            </div>
            <Button variant="hero" onClick={() => toast.success("Profile saved")}>Save changes</Button>
          </Panel>
        </TabsContent>

        <TabsContent value="users">
          <Panel>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="relative max-w-xs flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…" className="pl-9" />
              </div>
              <Button variant="hero" size="sm" onClick={() => toast.success("Invite sent")}>Invite user</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 text-left text-muted-foreground">
                    <th className="py-2 font-medium">Name</th>
                    <th className="py-2 font-medium">Email</th>
                    <th className="py-2 font-medium">Role</th>
                    <th className="py-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id} className="border-b border-border/30">
                      <td className="py-3 font-medium">{u.name}</td>
                      <td className="py-3 text-muted-foreground">{u.email}</td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs">
                          {u.role === "Admin" && <Shield className="h-3 w-3 text-primary" />}
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => toast("Edit user (demo)")} aria-label="Edit"><Pencil className="h-4 w-4 text-muted-foreground hover:text-foreground" /></button>
                          <button onClick={() => setUsers((p) => p.filter((x) => x.id !== u.id))} aria-label="Delete"><Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="platform">
          <Panel className="max-w-xl space-y-4">
            <div className="space-y-2">
              <Label>Platform name</Label>
              <Input defaultValue="Nova AI" />
            </div>
            <div className="space-y-2">
              <Label>Default AI model</Label>
              <Input defaultValue="nova-flash" />
            </div>
            {[
              ["Auto-summarize conversations", "Generate a summary when a chat is closed."],
              ["Enable voice assistant", "Allow customers to use voice input."],
              ["Public knowledge base", "Let the AI answer from uploaded documents."],
            ].map(([t, d]) => (
              <div key={t} className="flex items-center justify-between rounded-xl bg-secondary/50 p-3">
                <div>
                  <p className="text-sm font-medium">{t}</p>
                  <p className="text-xs text-muted-foreground">{d}</p>
                </div>
                <Switch defaultChecked />
              </div>
            ))}
            <Button variant="hero" onClick={() => toast.success("Configuration saved")}>Save configuration</Button>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}

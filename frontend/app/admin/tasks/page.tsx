"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  Flag,
  Tag,
  Link2,
  Users,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminLoader } from "@/components/admin/AdminLoader";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { cn } from "@/lib/utils";
import {
  useTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
  type CreateTaskInput,
} from "@/hooks/useTasks";
import { useAdmins } from "@/hooks/useAdmins";
import { getCurrentAdminRole } from "@/lib/auth";
import { PRIVILEGED_ROLES } from "@/lib/roles";
import { mediaUrl } from "@/lib/mediaUrl";
import { toast } from "sonner";

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "InProgress", label: "In Progress" },
  { value: "review", label: "Review" },
  { value: "completed", label: "Completed" },
];

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const statusBadge = (status: TaskStatus): string => {
  if (status === "completed") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  if (status === "InProgress") return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
  if (status === "review") return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  return "border-border bg-muted text-muted-foreground";
};

const priorityBadge = (priority: TaskPriority): string => {
  if (priority === "high") return "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-400";
  if (priority === "medium") return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  return "border-border bg-muted text-muted-foreground";
};

const emptyForm: CreateTaskInput = {
  title: "",
  description: "",
  assignedTo: [],
  type: "Feature",
  deadline: new Date().toISOString().slice(0, 10),
  status: "pending",
  references: "",
  priority: "medium",
};

export default function AdminTasksPage() {
  const currentRole = getCurrentAdminRole();
  const isPrivileged = Boolean(currentRole && PRIVILEGED_ROLES.includes(currentRole));

  const { data: tasks = [], isLoading, isError } = useTasks();
  const { data: admins = [] } = useAdmins(isPrivileged);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [form, setForm] = useState<CreateTaskInput>(emptyForm);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = tasks.filter((task) => {
    const matchesSearch = [task.title, task.description, task.type, task.references].some(
      (f) => (f || "").toLowerCase().includes(searchTerm.toLowerCase())
    );
    const matchesStatus = statusFilter === "all" || task.status === statusFilter;
    const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const openCreate = () => {
    setEditingTask(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description,
      assignedTo: (task.assignedTo || []).map((a) => (typeof a === "string" ? a : a._id)),
      type: task.type,
      deadline: task.deadline ? task.deadline.slice(0, 10) : new Date().toISOString().slice(0, 10),
      status: task.status,
      references: task.references,
      priority: task.priority,
    });
    setDialogOpen(true);
  };

  const toggleAssignee = (adminId: string) => {
    setForm((prev) => {
      const exists = prev.assignedTo.includes(adminId);
      return {
        ...prev,
        assignedTo: exists
          ? prev.assignedTo.filter((id) => id !== adminId)
          : [...prev.assignedTo, adminId],
      };
    });
  };

  const handleSave = () => {
    if (!form.title.trim() || !form.description.trim() || !form.type.trim() || !form.references.trim() || !form.deadline) {
      toast.error("Please fill in all required task fields");
      return;
    }

    if (editingTask) {
      updateTask.mutate(
        { id: editingTask._id, data: form },
        {
          onSuccess: () => {
            setDialogOpen(false);
            setEditingTask(null);
          },
        }
      );
    } else {
      createTask.mutate(form, {
        onSuccess: () => {
          setDialogOpen(false);
          setForm(emptyForm);
        },
      });
    }
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    updateTask.mutate({ id: taskId, data: { status } });
  };

  const handleDelete = (id: string) => {
    deleteTask.mutate(id, {
      onSuccess: () => setConfirmDeleteId(null),
    });
  };

  if (isLoading) return <div className="p-8"><AdminLoader label="Loading tasks…" /></div>;
  if (isError) return <div className="p-8"><AdminEmptyState title="Failed to load tasks" description="Check your connection and try again." /></div>;

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      <AdminPageHeader
        title="Tasks"
        description={
          isPrivileged
            ? "Create, assign, and track team tasks."
            : "View and update the status of tasks assigned to you."
        }
      >
        {isPrivileged && (
          <Button className="gap-2" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New task
          </Button>
        )}
      </AdminPageHeader>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Total", value: tasks.length },
          { label: "Pending", value: tasks.filter((t) => t.status === "pending").length },
          { label: "In Progress", value: tasks.filter((t) => t.status === "InProgress").length },
          { label: "Completed", value: tasks.filter((t) => t.status === "completed").length },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader><CardTitle className="text-base">Filter & Search</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by title, description, type, or reference…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Priority" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                {PRIORITY_OPTIONS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(o) => !o && setDialogOpen(false)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingTask ? "Edit task" : "Create new task"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Implement dashboard analytics"
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Describe requirements and acceptance criteria (min 10 chars)…"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Type</Label>
                <Input
                  value={form.type}
                  onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                  placeholder="Feature / Bug / Design"
                />
              </div>
              <div className="space-y-2">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => setForm((p) => ({ ...p, priority: v as TaskPriority }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PRIORITY_OPTIONS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={form.status || "pending"}
                  onValueChange={(v) => setForm((p) => ({ ...p, status: v as TaskStatus }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>References</Label>
              <Input
                value={form.references}
                onChange={(e) => setForm((p) => ({ ...p, references: e.target.value }))}
                placeholder="Figma link, PR, or spec doc"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-muted-foreground" />
                Assign to ({form.assignedTo.length} selected)
              </Label>
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-border p-2">
                {admins.map((admin) => {
                  const selected = form.assignedTo.includes(admin._id);
                  return (
                    <button
                      key={admin._id}
                      type="button"
                      onClick={() => toggleAssignee(admin._id)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                        selected ? "bg-primary/10 text-primary" : "hover:bg-muted"
                      )}
                    >
                      <span className="truncate font-medium">
                        {admin.nickname} <span className="text-xs text-muted-foreground">(@{admin.username})</span>
                      </span>
                      <Badge variant="outline" className="text-[10px]">{admin.role}</Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={createTask.isPending || updateTask.isPending}
            >
              {createTask.isPending || updateTask.isPending
                ? "Saving…"
                : editingTask
                  ? "Save changes"
                  : "Create task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <Dialog open={!!confirmDeleteId} onOpenChange={(o) => !o && setConfirmDeleteId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Delete task?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            This action cannot be undone and will update assignee task counters.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => confirmDeleteId && handleDelete(confirmDeleteId)}
              disabled={deleteTask.isPending}
            >
              {deleteTask.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tasks Grid */}
      {filtered.length === 0 ? (
        <AdminEmptyState
          title="No tasks found"
          description={isPrivileged ? "Create a new task or adjust your filters." : "No tasks assigned to you match these filters."}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((task) => (
            <Card key={task._id} className="flex flex-col border-border shadow-sm transition-shadow hover:shadow-md">
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-lg leading-snug">{task.title}</CardTitle>
                  <Badge variant="outline" className={cn("shrink-0 capitalize", priorityBadge(task.priority))}>
                    <Flag className="mr-1 h-3 w-3" />
                    {task.priority}
                  </Badge>
                </div>
                <CardDescription className="line-clamp-3 text-xs">
                  {task.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="mt-auto space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className={cn("font-normal", statusBadge(task.status))}>
                    {STATUS_OPTIONS.find((s) => s.value === task.status)?.label ?? task.status}
                  </Badge>
                  <span className="flex items-center gap-1">
                    <Tag className="h-3 w-3" />
                    {task.type}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {task.deadline ? task.deadline.slice(0, 10) : "—"}
                  </span>
                </div>

                {task.references && (
                  <div className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <Link2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{task.references}</span>
                  </div>
                )}

                {Array.isArray(task.assignedTo) && task.assignedTo.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {task.assignedTo.map((assignee, idx) => {
                      if (typeof assignee === "string") {
                        return (
                          <Badge key={assignee + idx} variant="secondary" className="text-[11px]">
                            {assignee.slice(-6)}
                          </Badge>
                        );
                      }
                      return (
                        <div
                          key={assignee._id}
                          className="flex items-center gap-1.5 rounded-full border border-border bg-muted/50 py-0.5 pl-0.5 pr-2 text-xs"
                        >
                          <Avatar className="h-5 w-5">
                            <AvatarImage src={mediaUrl(assignee.pic ?? null)} alt={assignee.nickname} />
                            <AvatarFallback className="text-[9px]">
                              {assignee.nickname?.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="max-w-[90px] truncate">{assignee.nickname}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2 border-t border-border pt-3">
                  <Select
                    value={task.status}
                    onValueChange={(v) => handleStatusChange(task._id, v as TaskStatus)}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {isPrivileged && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 gap-1"
                        onClick={() => openEdit(task)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 gap-1 text-destructive"
                        onClick={() => setConfirmDeleteId(task._id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

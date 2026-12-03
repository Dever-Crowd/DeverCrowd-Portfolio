"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MessagesSquare, Send, Trash2, User } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminLoader } from "@/components/admin/AdminLoader";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import {
  useComments,
  useCreateComment,
  useDeleteComment,
} from "@/hooks/useComments";
import { useAdmins } from "@/hooks/useAdmins";
import { getCurrentAdminId, getCurrentAdminRole } from "@/lib/auth";
import { PRIVILEGED_ROLES } from "@/lib/roles";
import { toast } from "sonner";

export default function AdminCommentsPage() {
  const currentAdminId = getCurrentAdminId();
  const currentRole = getCurrentAdminRole();
  const isPrivileged = Boolean(
    currentRole && PRIVILEGED_ROLES.includes(currentRole),
  );

  const [selectedUserId, setSelectedUserId] = useState<string>("me");
  const [commentText, setCommentText] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const queryUserId =
    isPrivileged && selectedUserId !== "me" ? selectedUserId : undefined;
  const { data: comments = [], isLoading, isError } = useComments(queryUserId);
  const { data: admins = [] } = useAdmins(isPrivileged);
  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();

  const isViewingSelf =
    !queryUserId || (currentAdminId !== null && queryUserId === currentAdminId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      toast.error("Comment must be between 5 and 500 characters");
      return;
    }
    createComment.mutate(trimmed, {
      onSuccess: () => {
        setCommentText("");
        if (!isViewingSelf) {
          setSelectedUserId("me");
        }
      },
    });
  };

  const handleDelete = (id: string) => {
    deleteComment.mutate(id, {
      onSuccess: () => setConfirmDeleteId(null),
    });
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <AdminLoader label="Loading comments…" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8">
        <AdminEmptyState
          title="Failed to load comments"
          description="Check your connection and try again."
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      <AdminPageHeader
        title="Comments"
        description={
          isPrivileged
            ? "Post personal notes and review team member comments."
            : "Post and manage your personal admin comments."
        }
      >
        {isPrivileged && admins.length > 0 && (
          <Select value={selectedUserId} onValueChange={setSelectedUserId}>
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Filter by admin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="me">My comments</SelectItem>
              {admins
                .filter((a) => a._id !== currentAdminId)
                .map((a) => (
                  <SelectItem key={a._id} value={a._id}>
                    {a.nickname} (@{a.username})
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        )}
      </AdminPageHeader>

      {/* Post New Comment */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessagesSquare className="h-4 w-4 text-primary" />
            Add a comment
          </CardTitle>
          <CardDescription>
            Comments are saved to your account (5–500 characters).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Textarea
              rows={3}
              maxLength={500}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a note or status comment…"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {commentText.trim().length} / 500
              </span>
              <Button
                type="submit"
                size="sm"
                className="gap-2"
                disabled={
                  createComment.isPending || commentText.trim().length < 5
                }
              >
                <Send className="h-4 w-4" />
                {createComment.isPending ? "Posting…" : "Post comment"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Confirm Delete */}
      <Dialog
        open={!!confirmDeleteId}
        onOpenChange={(o) => !o && setConfirmDeleteId(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete comment?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmDeleteId && handleDelete(confirmDeleteId)}
              disabled={deleteComment.isPending}
            >
              {deleteComment.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Comments List */}
      {comments.length === 0 ? (
        <AdminEmptyState
          title="No comments yet"
          description={
            isViewingSelf
              ? "Write your first comment above."
              : "This team member has not posted any comments yet."
          }
        />
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const isOwner =
              currentAdminId !== null &&
              String(comment.userId) === String(currentAdminId);
            return (
              <Card key={comment._id} className="border-border shadow-sm">
                <CardContent className="flex items-start justify-between gap-4 p-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="gap-1 font-normal">
                        <User className="h-3 w-3" />@{comment.username}
                      </Badge>
                      {comment.createdAt && (
                        <span className="text-xs text-muted-foreground">
                          {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-foreground">
                      {comment.commentText}
                    </p>
                  </div>
                  {isOwner && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 text-destructive hover:text-destructive"
                      aria-label="Delete comment"
                      onClick={() => setConfirmDeleteId(comment._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

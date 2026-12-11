"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";

import { deleteCommentAction } from "@/app/actions/community";
import { ActionButton } from "@/components/action-button";
import { UserAvatar } from "@/components/user-avatar";
import type { Comment, Viewer } from "@/lib/types";
import { formatDate } from "@/lib/utils";

import { ReportDialog } from "./report-dialog";

export function CommentItem({ comment, viewer, postId }: { comment: Comment; viewer: Viewer | null; postId: string }) {
  const isOwner = viewer?.id === comment.user_id;

  return (
    <li className="flex gap-3 rounded-lg border border-border bg-card p-4">
      <Link href={`/profile/${comment.author.username}`} className="shrink-0">
        <UserAvatar name={comment.author.display_name} src={comment.author.avatar_url} size="sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2">
          <Link href={`/profile/${comment.author.username}`} className="text-[12.5px] font-medium hover:underline">
            {comment.author.display_name}
          </Link>
          <span className="font-mono text-[9.5px] text-muted-foreground">
            @{comment.author.username} · {formatDate(comment.created_at)}
          </span>
          <div className="ml-auto">
            {isOwner ? (
              <ActionButton
                action={deleteCommentAction}
                args={[comment.id, postId]}
                confirm="Delete this comment?"
                variant="ghost"
                size="icon-xs"
                aria-label="Delete comment"
              >
                <Trash2 className="size-3.5" />
              </ActionButton>
            ) : (
              <ReportDialog targetType="comment" targetId={comment.id} compact />
            )}
          </div>
        </div>
        <p className="mt-2 text-[13px] leading-6 text-foreground/90">{comment.body}</p>
      </div>
    </li>
  );
}

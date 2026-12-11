"use client";

import Link from "next/link";
import Image from "next/image";
import {
  HeartHandshake,
  Lightbulb,
  MessagesSquare,
  Sparkles,
  Trash2,
} from "lucide-react";

import { deletePostAction, toggleReactionAction } from "@/app/actions/community";
import { ActionButton } from "@/components/action-button";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { categoryAccent } from "@/lib/site";
import type { Post, ReactionKind, Viewer } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

import { ReportDialog } from "./report-dialog";

const reactions: { kind: ReactionKind; label: string; icon: typeof HeartHandshake }[] = [
  { kind: "support", label: "Support", icon: HeartHandshake },
  { kind: "helpful", label: "Helpful", icon: Lightbulb },
  { kind: "inspired", label: "Inspired", icon: Sparkles },
];

export function PostCard({
  post,
  viewer,
  detailed = false,
}: {
  post: Post;
  viewer: Viewer | null;
  detailed?: boolean;
}) {
  const isOwner = viewer?.id === post.user_id;
  const total = post.reactions.support + post.reactions.helpful + post.reactions.inspired;

  return (
    <article className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <Link href={`/profile/${post.author.username}`} className="shrink-0">
          <UserAvatar name={post.author.display_name} src={post.author.avatar_url} size="sm" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link
              href={`/profile/${post.author.username}`}
              className="text-[13px] font-medium hover:underline"
            >
              {post.author.display_name}
            </Link>
            <span className="font-mono text-[10px] text-muted-foreground">@{post.author.username}</span>
            <span className="font-mono text-[10px] text-muted-foreground">· {formatDate(post.created_at)}</span>
          </div>
          {post.challenge ? (
            <Link
              href={`/challenges/${post.challenge.slug}`}
              className={cn(
                "mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium",
                categoryAccent(undefined)
              )}
            >
              {post.challenge.title}
            </Link>
          ) : null}
        </div>
        {isOwner ? (
          <ActionButton
            action={deletePostAction}
            args={[post.id]}
            confirm="Delete this post? This cannot be undone."
            variant="ghost"
            size="icon-xs"
            aria-label="Delete post"
            title="Delete post"
          >
            <Trash2 className="size-3.5" />
          </ActionButton>
        ) : (
          <ReportDialog targetType="post" targetId={post.id} compact />
        )}
      </div>

      <p
        className={cn(
          "mt-4 whitespace-pre-line text-[13.5px] leading-6 text-foreground/90",
          !detailed && "line-clamp-6"
        )}
      >
        {post.body}
      </p>

      {post.image_url ? (
        <div className="mt-4 overflow-hidden rounded-lg border border-border">
          <Image
            src={post.image_url}
            alt="Photo shared by a member"
            width={900}
            height={500}
            className="max-h-96 w-full object-cover"
          />
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-border pt-4">
        {reactions.map(({ kind, label, icon: Icon }) => {
          const active = post.viewer_reactions.includes(kind);
          return (
            <ActionButton
              key={kind}
              action={toggleReactionAction}
              args={[post.id, kind]}
              variant={active ? "brand" : "ghost"}
              size="xs"
              className={cn("gap-1.5", active && "text-brand-foreground")}
              aria-label={`${label}: ${post.reactions[kind]}`}
            >
              <Icon className="size-3.5" />
              <span className="font-mono text-[10.5px]">{post.reactions[kind]}</span>
              <span className="hidden sm:inline">{label}</span>
            </ActionButton>
          );
        })}
        <span className="ml-auto font-mono text-[10px] text-muted-foreground">{total} reactions</span>
        {!detailed ? (
          <Button asChild variant="ghost" size="xs" className="gap-1.5">
            <Link href={`/community/${post.id}`}>
              <MessagesSquare className="size-3.5" /> {post.comment_count}
            </Link>
          </Button>
        ) : null}
      </div>
    </article>
  );
}

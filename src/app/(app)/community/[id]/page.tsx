import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessagesSquare } from "lucide-react";

import { CommentForm } from "@/components/community/comment-form";
import { CommentItem } from "@/components/community/comment-item";
import { PostCard } from "@/components/community/post-card";
import { Button } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { getComments, getPost } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const post = await getPost(id);
  return { title: post ? `Update from ${post.author.display_name}` : "Update" };
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, comments, viewer] = await Promise.all([getPost(id), getComments(id), getViewer()]);
  if (!post) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Button asChild variant="ghost" size="sm" className="gap-1.5 pl-0">
        <Link href="/community">
          <ArrowLeft className="size-3.5" /> Back to the feed
        </Link>
      </Button>

      <PostCard post={post} viewer={viewer} detailed />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-heading text-[17px] font-medium">
            <MessagesSquare className="size-4 text-muted-foreground" />
            {comments.length} {comments.length === 1 ? "comment" : "comments"}
          </h2>
        </div>
        {comments.length ? (
          <ul className="space-y-2">
            {comments.map((comment) => (
              <CommentItem key={comment.id} comment={comment} viewer={viewer} postId={post.id} />
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
            No comments yet. A specific question is a good place to start.
          </p>
        )}
      </section>

      {viewer ? (
        <CommentForm postId={post.id} viewer={viewer} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border p-5">
          <p className="text-[13px] text-muted-foreground">Sign in to join the conversation.</p>
          <Button asChild size="sm" variant="brand">
            <Link href={`/login?next=${encodeURIComponent(`/community/${post.id}`)}`}>Sign in</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

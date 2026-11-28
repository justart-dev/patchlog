"use client";

import { useState, useEffect } from "react";
import { useUser, SignInButton } from "@clerk/nextjs";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface Comment {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  parent_comment_id: string | null;
  user: {
    id: string;
    username: string | null;
    first_name: string | null;
    last_name: string | null;
    profile_image_url: string | null;
    clerk_user_id?: string;
  };
  is_owner?: boolean;
  replies?: Comment[];
}

interface CommentSectionProps {
  patchLogId: string;
}

const organizeComments = (comments: Comment[]): Comment[] => {
  const commentMap = new Map<string, Comment>();
  const rootComments: Comment[] = [];

  comments.forEach((comment) => {
    commentMap.set(comment.id, { ...comment, replies: [] });
  });

  comments.forEach((comment) => {
    const commentWithReplies = commentMap.get(comment.id)!;

    if (comment.parent_comment_id) {
      const parent = commentMap.get(comment.parent_comment_id);
      if (parent) {
        parent.replies!.push(commentWithReplies);
      }
    } else {
      rootComments.push(commentWithReplies);
    }
  });

  rootComments.forEach((comment) => {
    comment.replies!.sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  });

  return rootComments;
};

const getTotalCommentCount = (organizedComments: Comment[]): number => {
  return organizedComments.reduce((total, comment) => {
    return total + 1 + (comment.replies?.length || 0);
  }, 0);
};

export default function CommentSection({ patchLogId }: CommentSectionProps) {
  const { user, isSignedIn } = useUser();
  const [comments, setComments] = useState<Comment[]>([]);
  const [organizedComments, setOrganizedComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success" | "info";
    message: string;
  } | null>(null);

  useEffect(() => {
    fetchComments();
  }, [patchLogId]);

  useEffect(() => {
    if (!pendingDeleteId) return;
    const timer = window.setTimeout(() => setPendingDeleteId(null), 5000);
    return () => window.clearTimeout(timer);
  }, [pendingDeleteId]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const fetchComments = async () => {
    try {
      const response = await fetch(`/api/comments?patch_log_id=${patchLogId}`);
      const data = await response.json();

      if (data.success) {
        setComments(data.data);
        setOrganizedComments(organizeComments(data.data));
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
      setFeedback({ type: "error", message: "댓글을 불러오지 못했습니다." });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newComment.trim() || !isSignedIn) {
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          patch_log_id: patchLogId,
          content: newComment.trim(),
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        const updatedComments = [...comments, data.data];
        setComments(updatedComments);
        setOrganizedComments(organizeComments(updatedComments));
        setNewComment("");
        setFeedback({ type: "success", message: "댓글이 등록되었습니다." });
      } else {
        setFeedback({
          type: "error",
          message: `댓글 작성에 실패했습니다 (${response.status}): ${data.error || "알 수 없는 오류"}`,
        });
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
      setFeedback({ type: "error", message: "댓글 작성 중 오류가 발생했습니다." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();

    if (!replyContent.trim() || !isSignedIn) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          patch_log_id: patchLogId,
          content: replyContent.trim(),
          parent_comment_id: parentId,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const updatedComments = [...comments, data.data];
        setComments(updatedComments);
        setOrganizedComments(organizeComments(updatedComments));
        setReplyContent("");
        setReplyingTo(null);
        setFeedback({ type: "success", message: "답글이 등록되었습니다." });
      } else {
        setFeedback({
          type: "error",
          message: `답글 작성에 실패했습니다 (${response.status}): ${data.error || "알 수 없는 오류"}`,
        });
      }
    } catch (error) {
      console.error("Error submitting reply:", error);
      setFeedback({ type: "error", message: "답글 작성 중 오류가 발생했습니다." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditComment = async (commentId: string) => {
    if (!editContent.trim()) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/comments/${commentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: editContent.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const updatedComments = comments.map((comment) =>
          comment.id === commentId ? data.data : comment
        );
        setComments(updatedComments);
        setOrganizedComments(organizeComments(updatedComments));
        setEditingComment(null);
        setEditContent("");
        setFeedback({ type: "success", message: "댓글이 수정되었습니다." });
      } else {
        setFeedback({
          type: "error",
          message: `댓글 수정에 실패했습니다: ${data.error || "알 수 없는 오류"}`,
        });
      }
    } catch (error) {
      console.error("Error editing comment:", error);
      setFeedback({ type: "error", message: "댓글 수정 중 오류가 발생했습니다." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (pendingDeleteId !== commentId) {
      setPendingDeleteId(commentId);
      setFeedback({
        type: "info",
        message: "삭제하려면 같은 버튼을 한 번 더 눌러주세요.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const updatedComments = comments.filter(
          (comment) => comment.id !== commentId
        );
        setComments(updatedComments);
        setOrganizedComments(organizeComments(updatedComments));
        setFeedback({ type: "success", message: "댓글이 삭제되었습니다." });
        setPendingDeleteId(null);
      } else {
        setFeedback({
          type: "error",
          message: `댓글 삭제에 실패했습니다: ${data.error || "알 수 없는 오류"}`,
        });
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
      setFeedback({ type: "error", message: "댓글 삭제 중 오류가 발생했습니다." });
    } finally {
      setSubmitting(false);
    }
  };

  const isOwner = (comment: Comment): boolean => {
    if (typeof comment.is_owner === "boolean") return comment.is_owner;
    return user?.id === comment.user.clerk_user_id || false;
  };

  const getDisplayName = (comment: Comment) => {
    const { user: commentUser } = comment;
    if (commentUser.username) return commentUser.username;
    if (commentUser.first_name && commentUser.last_name) {
      return `${commentUser.first_name} ${commentUser.last_name}`;
    }
    if (commentUser.first_name) return commentUser.first_name;
    return "익명";
  };

  const renderUserAvatar = (
    commentUser: Comment["user"],
    size: "small" | "medium" = "medium"
  ) => {
    const sizeClasses = size === "small" ? "w-7 h-7" : "w-9 h-9";

    if (commentUser.profile_image_url) {
      return (
        <img
          src={commentUser.profile_image_url}
          alt={getDisplayName({ user: commentUser } as Comment)}
          className={`${sizeClasses} rounded-full object-cover border border-[var(--border-hairline)]`}
        />
      );
    }

    const displayName = getDisplayName({ user: commentUser } as Comment);

    return (
      <div
        className={`${sizeClasses} bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-full flex items-center justify-center`}
      >
        <span className="type-sm font-bold text-[var(--text-secondary)]">
          {displayName.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  };

  const renderContentWithMentions = (content: string) => {
    const mentionRegex = /@(\S+)/g;
    const parts = content.split(mentionRegex);

    return parts.map((part, index) => {
      if (index % 2 === 1) {
        return (
          <span key={index} className="text-[var(--semantic-buff)] font-semibold">
            @{part}
          </span>
        );
      }
      return part.split("\n").map((line, lineIndex, lines) => (
        <span key={`${index}-${lineIndex}`}>
          {line}
          {lineIndex < lines.length - 1 && <br />}
        </span>
      ));
    });
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-5 bg-[var(--bg-subtle)] rounded w-32" />
        <div className="h-20 bg-[var(--bg-subtle)] rounded" />
      </div>
    );
  }

  return (
    <div>
      <h2 className="type-heading font-black text-[var(--text-primary)] mb-6 tabular-nums">
        댓글 {getTotalCommentCount(organizedComments)}
      </h2>

      {feedback ? (
        <div
          className={`mb-5 rounded-sm border px-4 py-3 type-sm ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              : feedback.type === "error"
                ? "border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
          }`}
          role="status"
          aria-live="polite"
        >
          {feedback.message}
        </div>
      ) : null}

      {isSignedIn ? (
        <form onSubmit={handleSubmitComment} className="mb-8">
          <div className="space-y-3">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="패치에 대한 의견을 남겨보세요."
              aria-label="댓글 내용 입력"
              className="w-full p-3.5 border border-[var(--border-hairline)] rounded-sm resize-none focus:outline-none focus:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] type-body"
              rows={3}
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!newComment.trim() || submitting}
                className="px-5 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-sm type-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
              >
                {submitting ? "작성 중..." : "댓글 남기기"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="py-8 px-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-sm mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="type-body font-semibold text-[var(--text-secondary)]">
            로그인하고 패치에 대한 의견을 남겨보세요.
          </p>
          <SignInButton mode="modal">
            <button
              type="button"
              className="px-5 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-sm type-sm font-bold shrink-0 transition-colors duration-150"
            >
              로그인하고 댓글 남기기
            </button>
          </SignInButton>
        </div>
      )}

      <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
        {organizedComments.length === 0 ? (
          <div className="py-10 text-center type-body text-[var(--text-muted)]">
            아직 댓글이 없습니다. 첫 번째 의견을 남겨보세요.
          </div>
        ) : (
          organizedComments.map((comment) => (
            <div key={comment.id} className="py-6 space-y-4">
              <div className="flex gap-3.5">
                <div className="shrink-0">{renderUserAvatar(comment.user, "medium")}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-1.5">
                    <span className="type-sm font-bold text-[var(--text-primary)]">
                      {getDisplayName(comment)}
                    </span>
                    <span className="type-sm tabular-nums text-[var(--text-muted)]">
                      {format(new Date(comment.created_at), "yyyy년 MM월 dd일 HH:mm", {
                        locale: ko,
                      })}
                    </span>
                  </div>

                  {editingComment === comment.id ? (
                    <div className="mt-2">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        aria-label="댓글 수정 내용 입력"
                        className="w-full p-3 type-body border border-[var(--border-hairline)] rounded-sm resize-none focus:outline-none focus:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                        rows={3}
                      />
                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingComment(null);
                            setEditContent("");
                          }}
                          className="px-3.5 py-1.5 type-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditComment(comment.id)}
                          disabled={!editContent.trim() || submitting}
                          className="px-4 py-1.5 bg-[var(--text-primary)] text-[var(--bg-canvas)] rounded-sm type-sm font-bold disabled:opacity-50"
                        >
                          {submitting ? "수정 중..." : "저장"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="type-body text-[var(--text-secondary)] max-w-[65ch]">
                      {renderContentWithMentions(comment.content)}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center gap-4 type-sm">
                    {isSignedIn && !editingComment && (
                      <button
                        type="button"
                        onClick={() =>
                          setReplyingTo(replyingTo === comment.id ? null : comment.id)
                        }
                        className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        답글
                      </button>
                    )}

                    {isOwner(comment) && !editingComment && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingComment(comment.id);
                            setEditContent(comment.content);
                          }}
                          className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comment.id)}
                          className="font-semibold text-[var(--accent)] hover:underline"
                        >
                          {pendingDeleteId === comment.id ? "삭제 확인" : "삭제"}
                        </button>
                      </>
                    )}
                  </div>

                  {replyingTo === comment.id && isSignedIn && (
                    <form
                      onSubmit={(e) => handleSubmitReply(e, comment.id)}
                      className="mt-4 pl-4 border-l-2 border-[var(--border-hairline)]"
                    >
                      <textarea
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder={`@${getDisplayName(comment)} `}
                        aria-label="답글 내용 입력"
                        className="w-full p-3 type-body border border-[var(--border-hairline)] rounded-sm resize-none focus:outline-none focus:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                        rows={2}
                        onFocus={() => {
                          if (!replyContent) {
                            setReplyContent(`@${getDisplayName(comment)} `);
                          }
                        }}
                      />
                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(null);
                            setReplyContent("");
                          }}
                          className="px-3.5 py-1.5 type-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          취소
                        </button>
                        <button
                          type="submit"
                          disabled={!replyContent.trim() || submitting}
                          className="px-4 py-1.5 bg-[var(--accent)] text-white rounded-sm type-sm font-bold disabled:opacity-50"
                        >
                          {submitting ? "작성 중..." : "답글 등록"}
                        </button>
                      </div>
                    </form>
                  )}

                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-4 pl-4 border-l-2 border-[var(--border-hairline)] space-y-4">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="flex gap-3">
                          <div className="shrink-0">{renderUserAvatar(reply.user, "small")}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 mb-1">
                              <span className="type-sm font-bold text-[var(--text-primary)]">
                                {getDisplayName(reply)}
                              </span>
                              <span className="type-sm tabular-nums text-[var(--text-muted)]">
                                {format(new Date(reply.created_at), "MM월 dd일 HH:mm", {
                                  locale: ko,
                                })}
                              </span>
                            </div>

                            {editingComment === reply.id ? (
                              <div className="mt-1.5">
                                <textarea
                                  value={editContent}
                                  onChange={(e) => setEditContent(e.target.value)}
                                  aria-label="답글 수정 내용 입력"
                                  className="w-full p-2.5 type-body border border-[var(--border-hairline)] rounded-sm resize-none focus:outline-none focus:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                                  rows={2}
                                />
                                <div className="mt-2 flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingComment(null);
                                      setEditContent("");
                                    }}
                                    className="px-3 py-1.5 type-sm font-semibold text-[var(--text-muted)]"
                                  >
                                    취소
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleEditComment(reply.id)}
                                    disabled={!editContent.trim() || submitting}
                                    className="px-4 py-1.5 bg-[var(--text-primary)] text-[var(--bg-canvas)] rounded-sm type-sm font-bold disabled:opacity-50"
                                  >
                                    {submitting ? "수정 중..." : "저장"}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <p className="type-body text-[var(--text-secondary)]">
                                  {renderContentWithMentions(reply.content)}
                                </p>
                                {isOwner(reply) && !editingComment && (
                                  <div className="mt-2 flex items-center gap-3 type-sm">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingComment(reply.id);
                                        setEditContent(reply.content);
                                      }}
                                      className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                    >
                                      수정
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(reply.id)}
                                      className="font-semibold text-[var(--accent)] hover:underline"
                                    >
                                      {pendingDeleteId === reply.id ? "삭제 확인" : "삭제"}
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

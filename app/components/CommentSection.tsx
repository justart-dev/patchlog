"use client";

import { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface Comment {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  parent_comment_id: string | null;
  author_name: string;
  author_tag: string | null;
  is_admin: boolean;
  can_manage: boolean;
  replies?: Comment[];
}

interface CommentSectionProps {
  patchLogId: string;
}

const NICKNAME_STORAGE_KEY = "patchlog-comment-nickname";

const NICKNAME_PREFIXES = [
  "졸린",
  "배고픈",
  "신난",
  "지나가던",
  "퇴근한",
  "새벽의",
  "행복한",
  "궁아끼는",
  "한타중인",
  "버스탄",
  "진지한",
  "야식먹는",
];

const NICKNAME_HEROES = [
  "제프",
  "스파이디",
  "아이언맨",
  "그루트",
  "로켓",
  "캡아",
  "토르",
  "헐크",
  "로키",
  "매직",
  "베놈",
  "울버린",
  "맨티스",
  "스톰",
  "헬라",
  "호크아이",
];

const generateRandomNickname = (): string => {
  const prefix =
    NICKNAME_PREFIXES[Math.floor(Math.random() * NICKNAME_PREFIXES.length)];
  const hero =
    NICKNAME_HEROES[Math.floor(Math.random() * NICKNAME_HEROES.length)];
  return `${prefix} ${hero}`;
};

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

const isEdited = (comment: Comment): boolean => {
  const created = new Date(comment.created_at).getTime();
  const updated = new Date(comment.updated_at).getTime();
  return Number.isFinite(created) && Number.isFinite(updated) && updated - created > 5000;
};

export default function CommentSection({ patchLogId }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [organizedComments, setOrganizedComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Composer state
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [newComment, setNewComment] = useState("");
  const [honeypot, setHoneypot] = useState("");

  // Reply state
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyNickname, setReplyNickname] = useState("");
  const [replyPassword, setReplyPassword] = useState("");
  const [replyContent, setReplyContent] = useState("");

  // Edit state
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editPassword, setEditPassword] = useState("");

  // Delete state
  const [deletingComment, setDeletingComment] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "error" | "success" | "info";
    message: string;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NICKNAME_STORAGE_KEY);
      const initial = saved?.trim() || generateRandomNickname();
      setNickname(initial);
      setReplyNickname(initial);
    } catch {
      const fallback = generateRandomNickname();
      setNickname(fallback);
      setReplyNickname(fallback);
    }
  }, []);

  const handleRerollNickname = () => {
    const next = generateRandomNickname();
    setNickname(next);
    setReplyNickname(next);
  };

  const persistNickname = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    try {
      window.localStorage.setItem(NICKNAME_STORAGE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
    setNickname(trimmed);
    setReplyNickname(trimmed);
  };

  const fetchComments = useCallback(async () => {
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
  }, [patchLogId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nickname.trim() || nickname.trim().length < 2) {
      setFeedback({ type: "error", message: "닉네임은 2자 이상 입력해 주세요." });
      return;
    }
    if (password.trim().length < 4) {
      setFeedback({ type: "error", message: "비밀번호는 4자 이상 입력해 주세요." });
      return;
    }
    if (!newComment.trim()) {
      setFeedback({ type: "error", message: "댓글 내용을 입력해 주세요." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patch_log_id: patchLogId,
          author_name: nickname.trim(),
          password,
          content: newComment.trim(),
          website: honeypot,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        const updatedComments = [...comments, data.data];
        setComments(updatedComments);
        setOrganizedComments(organizeComments(updatedComments));
        persistNickname(nickname);
        setNewComment("");
        setPassword("");
        setFeedback({ type: "success", message: "댓글이 등록되었습니다." });
      } else {
        setFeedback({
          type: "error",
          message: data.error || "댓글 작성에 실패했습니다.",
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

    if (!replyNickname.trim() || replyNickname.trim().length < 2) {
      setFeedback({ type: "error", message: "닉네임은 2자 이상 입력해 주세요." });
      return;
    }
    if (replyPassword.trim().length < 4) {
      setFeedback({ type: "error", message: "비밀번호는 4자 이상 입력해 주세요." });
      return;
    }
    if (!replyContent.trim()) {
      setFeedback({ type: "error", message: "답글 내용을 입력해 주세요." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patch_log_id: patchLogId,
          author_name: replyNickname.trim(),
          password: replyPassword,
          content: replyContent.trim(),
          parent_comment_id: parentId,
          website: honeypot,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const updatedComments = [...comments, data.data];
        setComments(updatedComments);
        setOrganizedComments(organizeComments(updatedComments));
        persistNickname(replyNickname);
        setReplyContent("");
        setReplyPassword("");
        setReplyingTo(null);
        setFeedback({ type: "success", message: "답글이 등록되었습니다." });
      } else {
        setFeedback({
          type: "error",
          message: data.error || "답글 작성에 실패했습니다.",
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
    if (!editContent.trim()) {
      setFeedback({ type: "error", message: "수정할 내용을 입력해 주세요." });
      return;
    }
    if (!editPassword) {
      setFeedback({ type: "error", message: "작성 시 입력한 비밀번호를 입력해 주세요." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/comments/${commentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: editContent.trim(),
          password: editPassword,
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
        setEditPassword("");
        setFeedback({ type: "success", message: "댓글이 수정되었습니다." });
      } else {
        setFeedback({
          type: "error",
          message: data.error || "댓글 수정에 실패했습니다.",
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
    if (!deletePassword) {
      setFeedback({ type: "error", message: "작성 시 입력한 비밀번호를 입력해 주세요." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const updatedComments = comments.filter(
          (comment) =>
            comment.id !== commentId && comment.parent_comment_id !== commentId
        );
        setComments(updatedComments);
        setOrganizedComments(organizeComments(updatedComments));
        setDeletingComment(null);
        setDeletePassword("");
        setFeedback({ type: "success", message: "댓글이 삭제되었습니다." });
      } else {
        setFeedback({
          type: "error",
          message: data.error || "댓글 삭제에 실패했습니다.",
        });
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
      setFeedback({ type: "error", message: "댓글 삭제 중 오류가 발생했습니다." });
    } finally {
      setSubmitting(false);
    }
  };

  const renderAvatar = (comment: Comment, size: "small" | "medium" = "medium") => {
    const sizeClasses = size === "small" ? "w-7 h-7 text-xs" : "w-9 h-9 type-sm";
    const initial = (comment.author_name || "익").trim().charAt(0).toUpperCase();

    if (comment.is_admin) {
      return (
        <div
          className={`${sizeClasses} bg-[var(--accent)] text-white rounded-full flex items-center justify-center font-black`}
          aria-hidden="true"
        >
          P
        </div>
      );
    }

    return (
      <div
        className={`${sizeClasses} bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-full flex items-center justify-center font-bold text-[var(--text-secondary)]`}
        aria-hidden="true"
      >
        {initial}
      </div>
    );
  };

  const renderAuthorMeta = (comment: Comment, isReply = false) => (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-1.5">
      <span className="type-sm font-bold text-[var(--text-primary)]">
        {comment.author_name}
      </span>
      {comment.is_admin ? (
        <span className="px-1.5 py-0.5 text-[11px] font-bold leading-none rounded-sm bg-[var(--accent)] text-white tracking-tight">
          운영자
        </span>
      ) : comment.author_tag ? (
        <span className="font-mono text-xs text-[var(--text-muted)]">
          #{comment.author_tag}
        </span>
      ) : null}
      <span className="type-sm tabular-nums text-[var(--text-muted)]">
        {format(
          new Date(comment.created_at),
          isReply ? "MM월 dd일 HH:mm" : "yyyy년 MM월 dd일 HH:mm",
          { locale: ko }
        )}
        {isEdited(comment) ? " (수정됨)" : ""}
      </span>
    </div>
  );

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

  const renderDeleteConfirm = (commentId: string) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleDeleteComment(commentId);
      }}
      className="mt-3 p-3 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex flex-col sm:flex-row sm:items-center gap-2"
    >
      <input
        type="password"
        value={deletePassword}
        onChange={(e) => setDeletePassword(e.target.value)}
        placeholder="작성 시 비밀번호"
        aria-label="삭제 확인 비밀번호"
        autoComplete="off"
        maxLength={64}
        className="flex-1 sm:max-w-[200px] px-3 py-1.5 type-sm border border-[var(--border-hairline)] rounded-sm bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
      />
      <div className="flex items-center gap-2 sm:ml-auto">
        <button
          type="button"
          onClick={() => {
            setDeletingComment(null);
            setDeletePassword("");
          }}
          className="px-3 py-1.5 type-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          취소
        </button>
        <button
          type="submit"
          disabled={!deletePassword || submitting}
          className="px-3.5 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-sm type-sm font-bold disabled:opacity-50"
        >
          {submitting ? "삭제 중..." : "삭제 확인"}
        </button>
      </div>
    </form>
  );

  const renderEditForm = (commentId: string, rows = 3) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleEditComment(commentId);
      }}
      className="mt-2 space-y-2.5"
    >
      <textarea
        value={editContent}
        onChange={(e) => setEditContent(e.target.value)}
        aria-label="댓글 수정 내용 입력"
        maxLength={1000}
        className="w-full p-3 type-body border border-[var(--border-hairline)] rounded-sm resize-none focus:outline-none focus:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
        rows={rows}
      />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <input
          type="password"
          value={editPassword}
          onChange={(e) => setEditPassword(e.target.value)}
          placeholder="작성 시 비밀번호"
          aria-label="수정 확인 비밀번호"
          autoComplete="off"
          maxLength={64}
          className="w-full sm:w-48 px-3 py-1.5 type-sm border border-[var(--border-hairline)] rounded-sm bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingComment(null);
              setEditContent("");
              setEditPassword("");
            }}
            className="px-3.5 py-1.5 type-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!editContent.trim() || !editPassword || submitting}
            className="px-4 py-1.5 bg-[var(--text-primary)] text-[var(--bg-canvas)] rounded-sm type-sm font-bold disabled:opacity-50"
          >
            {submitting ? "수정 중..." : "저장"}
          </button>
        </div>
      </div>
    </form>
  );

  if (loading) {
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-5 bg-[var(--bg-subtle)] rounded w-32" />
        <div className="h-24 bg-[var(--bg-subtle)] rounded" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="type-heading font-black text-[var(--text-primary)] tabular-nums">
          댓글 {getTotalCommentCount(organizedComments)}
        </h2>
      </div>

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

      <form onSubmit={handleSubmitComment} className="mb-8 relative">
        {/* Honeypot for spam bots */}
        <input
          type="text"
          name="website"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] opacity-0 pointer-events-none h-0 w-0"
        />

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="닉네임 (2~16자)"
                aria-label="닉네임"
                maxLength={16}
                className="w-full pl-3.5 pr-9 py-2.5 type-sm border border-[var(--border-hairline)] rounded-sm bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
              />
              <button
                type="button"
                onClick={handleRerollNickname}
                title="다른 닉네임"
                aria-label="다른 닉네임 생성"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-sm text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <path d="M21 3v6h-6" />
                </svg>
              </button>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호 (수정·삭제용, 4자 이상)"
              aria-label="비밀번호"
              autoComplete="new-password"
              maxLength={64}
              className="w-full px-3.5 py-2.5 type-sm border border-[var(--border-hairline)] rounded-sm bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="패치에 대한 의견을 자유롭게 남겨보세요."
            aria-label="댓글 내용 입력"
            maxLength={1000}
            className="w-full p-3.5 border border-[var(--border-hairline)] rounded-sm resize-none focus:outline-none focus:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] type-body"
            rows={3}
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs tabular-nums text-[var(--text-muted)]">
              {newComment.length} / 1,000
            </span>
            <button
              type="submit"
              disabled={
                !nickname.trim() ||
                password.trim().length < 4 ||
                !newComment.trim() ||
                submitting
              }
              className="px-5 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-sm type-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
            >
              {submitting ? "작성 중..." : "댓글 남기기"}
            </button>
          </div>
        </div>
      </form>

      <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
        {organizedComments.length === 0 ? (
          <div className="py-10 text-center type-body text-[var(--text-muted)]">
            아직 댓글이 없습니다. 첫 번째 의견을 남겨보세요.
          </div>
        ) : (
          organizedComments.map((comment) => (
            <div key={comment.id} className="py-6 space-y-4">
              <div className="flex gap-3.5">
                <div className="shrink-0">{renderAvatar(comment, "medium")}</div>
                <div className="flex-1 min-w-0">
                  {renderAuthorMeta(comment, false)}

                  {editingComment === comment.id ? (
                    renderEditForm(comment.id, 3)
                  ) : (
                    <p
                      className={`type-body max-w-[65ch] break-words ${
                        comment.is_admin
                          ? "text-[var(--text-primary)] font-medium"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {renderContentWithMentions(comment.content)}
                    </p>
                  )}

                  {editingComment !== comment.id && (
                    <div className="mt-2.5 flex items-center gap-4 type-sm">
                      <button
                        type="button"
                        onClick={() => {
                          setDeletingComment(null);
                          setDeletePassword("");
                          if (replyingTo === comment.id) {
                            setReplyingTo(null);
                          } else {
                            setReplyingTo(comment.id);
                            setReplyNickname((prev) => prev || nickname);
                            setReplyContent(`@${comment.author_name}\n`);
                          }
                        }}
                        className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        답글
                      </button>

                      {comment.can_manage && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setDeletingComment(null);
                              setDeletePassword("");
                              setReplyingTo(null);
                              setEditingComment(comment.id);
                              setEditContent(comment.content);
                              setEditPassword("");
                            }}
                            className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingComment(null);
                              setReplyingTo(null);
                              setDeletingComment(
                                deletingComment === comment.id ? null : comment.id
                              );
                              setDeletePassword("");
                            }}
                            className="font-semibold text-[var(--accent)] hover:underline"
                          >
                            삭제
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {deletingComment === comment.id && renderDeleteConfirm(comment.id)}

                  {replyingTo === comment.id && (
                    <form
                      onSubmit={(e) => handleSubmitReply(e, comment.id)}
                      className="mt-4 max-sm:-ml-[50px] pl-3 sm:pl-4 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={replyNickname}
                          onChange={(e) => setReplyNickname(e.target.value)}
                          placeholder="닉네임 (2~16자)"
                          aria-label="답글 닉네임"
                          maxLength={16}
                          className="w-full px-3 py-2 type-sm border border-[var(--border-hairline)] rounded-sm bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                        <input
                          type="password"
                          value={replyPassword}
                          onChange={(e) => setReplyPassword(e.target.value)}
                          placeholder="비밀번호 (4자 이상)"
                          aria-label="답글 비밀번호"
                          autoComplete="new-password"
                          maxLength={64}
                          className="w-full px-3 py-2 type-sm border border-[var(--border-hairline)] rounded-sm bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                      </div>

                      <textarea
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="답글 내용을 입력하세요"
                        autoFocus
                        aria-label="답글 내용 입력"
                        maxLength={1000}
                        className="w-full p-3 type-body border border-[var(--border-hairline)] rounded-sm resize-none focus:outline-none focus:border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                        rows={2}
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(null);
                            setReplyContent("");
                            setReplyPassword("");
                          }}
                          className="px-3.5 py-1.5 type-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          취소
                        </button>
                        <button
                          type="submit"
                          disabled={
                            !replyNickname.trim() ||
                            replyPassword.trim().length < 4 ||
                            !replyContent.trim() ||
                            submitting
                          }
                          className="px-4 py-1.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white rounded-sm type-sm font-bold disabled:opacity-50"
                        >
                          {submitting ? "작성 중..." : "답글 등록"}
                        </button>
                      </div>
                    </form>
                  )}

                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-4 max-sm:-ml-[50px] pl-1 sm:pl-4 space-y-4">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="flex gap-2 sm:gap-2.5">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="mt-2 h-3 w-3 shrink-0 self-start text-[var(--text-muted)]"
                          >
                            <path d="M5 3v6.5a2 2 0 0 0 2 2h6" />
                            <path d="M10.5 8.5 13 11 10.5 13.5" />
                          </svg>
                          <div className="shrink-0">{renderAvatar(reply, "small")}</div>
                          <div className="flex-1 min-w-0">
                            {renderAuthorMeta(reply, true)}

                            {editingComment === reply.id ? (
                              renderEditForm(reply.id, 2)
                            ) : (
                              <>
                                <p
                                  className={`type-body break-words ${
                                    reply.is_admin
                                      ? "text-[var(--text-primary)] font-medium"
                                      : "text-[var(--text-secondary)]"
                                  }`}
                                >
                                  {renderContentWithMentions(reply.content)}
                                </p>
                                {reply.can_manage && (
                                  <div className="mt-2 flex items-center gap-3 type-sm">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDeletingComment(null);
                                        setDeletePassword("");
                                        setEditingComment(reply.id);
                                        setEditContent(reply.content);
                                        setEditPassword("");
                                      }}
                                      className="font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                    >
                                      수정
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingComment(null);
                                        setDeletingComment(
                                          deletingComment === reply.id ? null : reply.id
                                        );
                                        setDeletePassword("");
                                      }}
                                      className="font-semibold text-[var(--accent)] hover:underline"
                                    >
                                      삭제
                                    </button>
                                  </div>
                                )}
                                {deletingComment === reply.id &&
                                  renderDeleteConfirm(reply.id)}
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

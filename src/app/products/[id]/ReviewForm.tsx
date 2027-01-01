"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { submitReview, deleteReview } from "@/lib/actions";

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewForm({
  productId,
  isLoggedIn,
  userReview,
}: {
  productId: string;
  isLoggedIn: boolean;
  userReview: { rating: number; comment: string } | null;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(userReview?.rating ?? 0);
  const [comment, setComment] = useState(userReview?.comment ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!isLoggedIn) {
    return (
      <div className="bg-white dark:bg-[#1a2b24] rounded-xl p-6 border border-gray-100 dark:border-gray-800 mb-6">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
          Sign in to write a review.
        </p>
        <Link
          href={`/auth/login?callbackUrl=/products/${productId}`}
          className="inline-flex px-6 py-2.5 rounded-full bg-[#1b4d3e] text-white text-sm font-semibold hover:bg-[#143d30] transition"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await submitReview(productId, rating, comment);
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success(userReview ? "Review updated" : "Review posted");
        router.refresh();
      }
    });
  };

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteReview(productId);
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        toast.success("Review deleted");
        setRating(0);
        setComment("");
        router.refresh();
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-[#1a2b24] rounded-xl p-6 border border-gray-100 dark:border-gray-800 mb-6"
    >
      <h3 className="font-medium text-[#1b4d3e] dark:text-[#4caf7a] mb-1">
        {userReview ? "Your review" : "Write a review"}
      </h3>
      <p className="text-xs text-gray-400 mb-4">
        {userReview
          ? "You can update or delete your review."
          : "One review per account. You can update it later."}
      </p>

      <div className="flex items-center gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            aria-pressed={rating === n}
            className="text-2xl leading-none text-[#d4a373] hover:scale-110 transition focus:outline-none focus:ring-2 focus:ring-[#d4a373] rounded"
          >
            {n <= rating ? "★" : "☆"}
          </button>
        ))}
        {rating > 0 && (
          <span className="text-sm text-gray-500 dark:text-gray-400 ml-1">
            {RATING_LABELS[rating]}
          </span>
        )}
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        rows={4}
        placeholder="How was this product? Materials, quality, delivery..."
        className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent px-4 py-3 text-sm text-gray-700 dark:text-gray-300 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#d4a373]"
      />

      <div className="flex items-center justify-between mt-1 mb-4">
        <span className="text-xs text-red-500">{error ?? ""}</span>
        <span className="text-xs text-gray-400">{comment.length}/1000</span>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || rating === 0 || !comment.trim()}
          className="inline-flex px-6 py-2.5 rounded-full bg-[#1b4d3e] text-white text-sm font-semibold hover:bg-[#143d30] transition disabled:opacity-50"
        >
          {pending ? "Saving..." : userReview ? "Update review" : "Post review"}
        </button>
        {userReview && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className="text-sm text-red-600 dark:text-red-400 underline underline-offset-4 hover:text-red-500 transition disabled:opacity-50"
          >
            Delete my review
          </button>
        )}
      </div>
    </form>
  );
}

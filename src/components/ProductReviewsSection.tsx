import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MapPin, ShieldCheck, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ReviewRecord } from '../types/commerce';

interface ProductReviewsSectionProps {
  productId: string;
  productSku: string;
  productName: string;
}

const LOCALITY_PRESETS = [
  'Maninagar, Ahmedabad',
  'Daxini Society, Maninagar',
  'Kankaria, Ahmedabad',
  'Ghodasar, Ahmedabad',
  'Khokhra, Ahmedabad',
  'Isanpur, Ahmedabad',
  'Vastral, Ahmedabad',
  'Satellite, Ahmedabad',
];

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  productId,
  productSku,
  productName,
}) => {
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const { t } = useLanguage();

  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [rating, setRating] = useState(5);
  const [authorName, setAuthorName] = useState(user?.displayName ?? '');
  const [locality, setLocality] = useState('Maninagar, Ahmedabad');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`);
      if (res.ok) {
        setReviews((await res.json()) as ReviewRecord[]);
      }
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName);
    }
  }, [user, authorName]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 4.8;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((sum / reviews.length).toFixed(1));
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !comment.trim() || !authorName.trim()) {
      setFormMsg('Please enter your name, headline, and experience.');
      return;
    }

    if (!user) {
      const ok = await signInWithGoogle();
      if (!ok) return;
    }

    setSubmitting(true);
    setFormMsg('');
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Sign in required to publish a review.');
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          productSku,
          authorName: authorName.trim(),
          locality,
          rating,
          title: title.trim(),
          comment: comment.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not publish review.');

      setReviews((prev) => [payload as ReviewRecord, ...prev]);
      setTitle('');
      setComment('');
      setShowForm(false);
    } catch (err: unknown) {
      setFormMsg(err instanceof Error ? err.message : 'Unable to publish review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card-aquatic rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6e6f5] pb-5">
        <div className="space-y-1.5">
          <p className="font-tech text-xs font-semibold text-[#005baf] uppercase tracking-wider">
            AHMEDABAD NEIGHBORHOOD PROOF · {productSku}
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a2540]">
            {t('reviews.title')}
          </h2>
          <div className="flex items-center gap-3 text-sm">
            <span className="font-tech text-xl font-bold text-[#0a2540] tabular-nums">
              {avgRating} / 5
            </span>
            <div className="flex items-center gap-0.5" aria-label={`Rated ${avgRating} out of 5`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-4 h-4 ${
                    star <= Math.round(avgRating)
                      ? 'text-[#f59e0b] fill-[#f59e0b]'
                      : 'text-[#cbd5e1]'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs text-[#404754]">
              ({reviews.length} local {reviews.length === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="h-10 px-4 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showForm ? 'Cancel Review' : 'Write a Local Review'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-xl bg-[#f9fcff] border border-[#d6e6f5] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#0a2540]">
              Reviewing {productName}
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  aria-label={`Rate ${s} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-5 h-5 ${
                      s <= rating ? 'text-[#f59e0b] fill-[#f59e0b]' : 'text-[#cbd5e1]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your Name (e.g. Bharatbhai Shah)"
              className="h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
            />
            <select
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              aria-label="Ahmedabad Locality"
              className="h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
            >
              {LOCALITY_PRESETS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short review headline (e.g. Excellent borewell TDS purification)"
            className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
          />

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share installation quality, taste/heating performance, and showroom support..."
            className="w-full p-3.5 rounded-lg bg-white border border-[#d6e6f5] text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
          />

          {formMsg && (
            <p className="text-xs font-semibold text-[#e11d48]">{formMsg}</p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-5 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {submitting ? 'Publishing...' : user ? 'Publish Review' : 'Sign in & Publish'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1].map((idx) => (
            <div key={idx} className="h-32 rounded-xl bg-[#f4f9fd] animate-pulse border border-[#d6e6f5]" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-[#d6e6f5] text-center space-y-2">
          <p className="text-sm font-bold text-[#0a2540]">Be the first Ahmedabad customer to review this unit.</p>
          <p className="text-xs text-[#404754]">
            Share your real-world experience to help families across Maninagar &amp; Ahmedabad choose confidently.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="p-5 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'text-[#f59e0b] fill-[#f59e0b]' : 'text-[#cbd5e1]'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.verifiedBuyer && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00a86b]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified Buyer</span>
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-bold text-[#0a2540]">{rev.title}</h3>
                <p className="text-xs text-[#404754] leading-relaxed">{rev.comment}</p>
              </div>

              <div className="pt-3 border-t border-[#eaf4fc] flex items-center justify-between gap-2 text-[11px] text-[#717785]">
                <span className="font-semibold text-[#0a2540] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#005baf]" />
                  <span>{rev.authorName}</span>
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-[#005baf] shrink-0" />
                  <span>{rev.locality}</span>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

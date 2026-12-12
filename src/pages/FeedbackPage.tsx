import React, { useState } from 'react';
import { CheckCircle2, MessageSquareHeart, Star } from 'lucide-react';
import { apiRequest } from '../lib/api';

function StarRatingInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E87524]/15 bg-white px-4 py-3">
      <span className="text-sm font-semibold text-[#33251D]">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${label} ${star} stars`}
            className="p-0.5 transition-transform hover:scale-110"
          >
            <Star
              className={`h-6 w-6 ${
                star <= value
                  ? 'fill-[#E87524] text-[#E87524]'
                  : 'text-stone-300'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function FeedbackPage() {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [foodRating, setFoodRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(5);
  const [cleanlinessRating, setCleanlinessRating] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [comments, setComments] = useState('');
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/public/feedback', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName || null,
          phone: phone || null,
          foodRating,
          serviceRating,
          cleanlinessRating,
          overallRating,
          comments,
          wouldRecommend,
        }),
      });
      setSuccessMsg(res.message);
      setComments('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED] pb-20">
      <div className="bg-gradient-to-r from-[#33251D] to-[#4A2512] py-12 text-[#FFF8ED]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857]/20 px-3 py-1 text-xs font-bold text-[#FFC857]">
            <MessageSquareHeart className="h-3.5 w-3.5" />
            Guest Experience
          </span>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white">
            Share Your Feedback
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#FFF8ED]/80">
            Your feedback goes directly to our management dashboard and helps us serve you better. Private feedback is never published without permission.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6 lg:px-8">
        {successMsg ? (
          <div className="rounded-3xl border border-[#E87524]/25 bg-[#FFFDF8] p-10 text-center shadow-warm space-y-4">
            <CheckCircle2 className="mx-auto h-14 w-14 text-[#1F7A44]" />
            <h2 className="font-display text-3xl font-bold text-[#33251D]">Thank You!</h2>
            <p className="text-sm text-[#6B5446] max-w-md mx-auto">{successMsg}</p>
            <button
              type="button"
              onClick={() => setSuccessMsg('')}
              className="rounded-full bg-[#E87524] px-6 py-2.5 text-sm font-bold text-white"
            >
              Submit Another Review
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#E87524]/20 bg-[#FFFDF8] p-6 sm:p-8 shadow-card space-y-5"
          >
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#33251D] mb-1">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Guest name"
                  className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#33251D] mb-1">
                  Mobile Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <StarRatingInput label="Food Quality" value={foodRating} onChange={setFoodRating} />
              <StarRatingInput label="Service" value={serviceRating} onChange={setServiceRating} />
              <StarRatingInput
                label="Cleanliness"
                value={cleanlinessRating}
                onChange={setCleanlinessRating}
              />
              <StarRatingInput
                label="Overall Experience"
                value={overallRating}
                onChange={setOverallRating}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#33251D] mb-1">
                Written Feedback *
              </label>
              <textarea
                required
                rows={4}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Tell us about your dishes, ambience, or any suggestions..."
                className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#FFF8ED] border border-[#E87524]/20 px-4 py-3">
              <span className="text-sm font-semibold text-[#33251D]">
                Would you recommend us to friends & family?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWouldRecommend(true)}
                  className={`rounded-full px-4 py-1 text-xs font-bold ${
                    wouldRecommend
                      ? 'bg-[#1F7A44] text-white'
                      : 'bg-white border border-stone-300 text-[#33251D]'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setWouldRecommend(false)}
                  className={`rounded-full px-4 py-1 text-xs font-bold ${
                    !wouldRecommend
                      ? 'bg-red-600 text-white'
                      : 'bg-white border border-stone-300 text-[#33251D]'
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] py-3.5 text-sm font-bold text-white shadow-md hover:brightness-105 disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

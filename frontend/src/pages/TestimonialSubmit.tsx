import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError, checkTestimonialInvite, submitTestimonial } from "../api/client";
import Logo from "../components/Logo";
import "./Register.css";
import "./TestimonialSubmit.css";

type State = "loading" | "ready" | "invalid" | "used" | "error" | "done";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const MAX_TEXT = 2000;

const MESSAGES: Partial<Record<State, { title: string; text: string }>> = {
  invalid: {
    title: "Invalid link",
    text: "This testimonial link is not valid. Please ask for a new one.",
  },
  used: {
    title: "Link already used",
    text: "A testimonial has already been submitted with this link.",
  },
  error: {
    title: "Something went wrong",
    text: "The link could not be checked. Please try again in a moment.",
  },
  done: {
    title: "Testimonial sent",
    text: "Thank you! Your testimonial will be reviewed shortly.",
  },
};

/** What a failed check or submission says about the link itself, if anything. */
function linkState(err: unknown): State | null {
  if (err instanceof ApiError && err.status === 404) return "invalid";
  if (err instanceof ApiError && err.status === 409) return "used";
  return null;
}

export default function TestimonialSubmit() {
  const { token = "" } = useParams<{ token: string }>();
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [textLength, setTextLength] = useState(0);

  useEffect(() => {
    checkTestimonialInvite(token)
      .then(() => setState("ready"))
      .catch((err: unknown) => setState(linkState(err) ?? "error"));
  }, [token]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError("");
    if (file && file.size > MAX_PHOTO_SIZE) {
      setError("Photo is too large. The limit is 5 MB.");
      e.target.value = "";
      setPreview(null);
      return;
    }
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const photo = data.get("photo");
    if (photo instanceof File && !photo.name) data.delete("photo");
    setError("");
    setSubmitting(true);
    try {
      await submitTestimonial(token, data);
      setState("done");
    } catch (err) {
      const next = linkState(err);
      if (next) setState(next);
      else setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const message = MESSAGES[state];

  return (
    <div className="register">
      <div className="register-card testimonial-submit-card">
        <Link to="/" className="auth-brand"><Logo variant="stacked" /></Link>

        {state === "loading" && <p className="testimonial-submit-loading">Checking your link…</p>}

        {message && (
          <div className="register-header testimonial-submit-message" role="status">
            <h1>{message.title}</h1>
            <p>{message.text}</p>
          </div>
        )}

        {state === "ready" && (
          <>
            <div className="register-header">
              <h1>Share your experience</h1>
              <p>A few words about working together. It will be reviewed before it appears on the site.</p>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="testimonial-submit-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="tm-name">Name</label>
                  <input id="tm-name" name="name" className="form-input" maxLength={100} autoComplete="name" required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="tm-role">Role</label>
                  <input id="tm-role" name="role" className="form-input" maxLength={100} autoComplete="organization-title" placeholder="Your role" required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tm-company">Company</label>
                <input id="tm-company" name="company" className="form-input" maxLength={100} autoComplete="organization" required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tm-text">Testimonial</label>
                <textarea
                  id="tm-text"
                  name="testimonial_text"
                  className="form-input"
                  rows={6}
                  maxLength={MAX_TEXT}
                  onChange={(e) => setTextLength(e.target.value.length)}
                  required
                />
                <span className="testimonial-submit-hint">{textLength} / {MAX_TEXT}</span>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tm-photo">Photo (optional)</label>
                <div className="testimonial-submit-photo">
                  {preview && <img src={preview} alt="Your selected photo" />}
                  <input id="tm-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} />
                </div>
                <span className="testimonial-submit-hint">JPG, PNG or WebP, up to 5 MB. Shown publicly with your testimonial.</span>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tm-linkedin">LinkedIn profile URL (optional)</label>
                <input id="tm-linkedin" name="linkedin_url" className="form-input" inputMode="url" placeholder="https://www.linkedin.com/in/your-name" />
              </div>
              {error && <div className="alert-error" role="alert">{error}</div>}
              <button type="submit" className="btn-register" disabled={submitting}>
                {submitting ? "Sending…" : "Submit Testimonial"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { X } from "lucide-react";
import type { Court } from "@/lib/types";
import { api, courtImage } from "@/lib/api";
import { ErrorBox } from "./ui";

export function CourtEditor({
  court,
  close,
  saved,
}: {
  court: Court | null;
  close: () => void;
  saved: () => void;
}) {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photo, setPhoto] = useState(
    court?.image ||
      "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=85",
  );
  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy && !uploading) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        className="modal"
      >
        <div className="modal-heading">
          <div>
            <div className="eyebrow">YOUR COURT, YOUR WAY</div>
            <h2 id="editor-title">
              {court ? "Edit your court" : "Make room for more play"}
            </h2>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close editor"
            disabled={busy || uploading}
            onClick={close}
          >
            <X />
          </button>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (uploading || busy) return;
            setBusy(true);
            setError(null);
            const data = new FormData(e.currentTarget);
            const input = {
              name: String(data.get("name")).trim(),
              sport: String(data.get("sport")),
              area: String(data.get("area")).trim(),
              address: String(data.get("address")).trim(),
              description: String(data.get("description")).trim(),
              price: Math.round(Number(data.get("price")) * 100),
              image: photo,
              amenities: String(data.get("amenities"))
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              indoor: data.get("indoor") === "true",
              open_hour: Number(data.get("open_hour")),
              close_hour: Number(data.get("close_hour")),
            };
            if (input.close_hour <= input.open_hour) {
              setError(new Error("Closing time must be after opening time."));
              setBusy(false);
              return;
            }
            if (
              input.amenities.length > 8 ||
              input.amenities.some((a) => a.length < 2 || a.length > 40)
            ) {
              setError(
                new Error("Use up to 8 amenities, each 2–40 characters."),
              );
              setBusy(false);
              return;
            }
            if (
              !/^https:\/\/images\.unsplash\.com\/[^\s]+$/.test(input.image) &&
              !/^\/api\/images\/[0-9a-f-]{36}$/.test(input.image)
            ) {
              setError(
                new Error(
                  "Upload a photo or use an image URL from images.unsplash.com.",
                ),
              );
              setBusy(false);
              return;
            }
            try {
              await api(court ? `/courts/${court.id}` : "/courts", {
                method: court ? "PUT" : "POST",
                body: JSON.stringify(input),
              });
              saved();
            } catch (err) {
              setError(err);
              setBusy(false);
            }
          }}
        >
          <label className="field">
            Court name
            <input
              name="name"
              required
              minLength={3}
              maxLength={100}
              defaultValue={court?.name}
              autoFocus
              placeholder="A name people will remember"
            />
          </label>
          <div className="form-row">
            <label className="field">
              Sport
              <select name="sport" defaultValue={court?.sport || "Tennis"}>
                {["Tennis", "Badminton", "Football", "Basketball", "Padel"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
            <label className="field">
              Neighborhood
              <input
                name="area"
                required
                minLength={2}
                maxLength={80}
                defaultValue={court?.area}
                placeholder="e.g. Gulshan"
              />
            </label>
          </div>
          <label className="field">
            Street address
            <input
              name="address"
              required
              minLength={5}
              maxLength={200}
              defaultValue={court?.address}
            />
          </label>
          <label className="field">
            About this court
            <textarea
              name="description"
              required
              minLength={30}
              maxLength={3000}
              rows={4}
              defaultValue={court?.description}
              placeholder="Tell players what makes your space special. At least 30 characters."
            />
          </label>
          <div className="form-row">
            <label className="field">
              Hourly price (USD)
              <input
                type="number"
                name="price"
                required
                min={5}
                max={1000}
                step="0.01"
                defaultValue={court ? court.price / 100 : 20}
              />
            </label>
            <label className="field">
              Court type
              <select
                name="indoor"
                defaultValue={court?.indoor ? "true" : "false"}
              >
                <option value="false">Outdoor</option>
                <option value="true">Indoor</option>
              </select>
            </label>
          </div>
          <div className="form-row">
            <label className="field">
              Opening hour (0–22)
              <input
                type="number"
                name="open_hour"
                min={0}
                max={22}
                required
                defaultValue={court?.open_hour ?? 6}
              />
            </label>
            <label className="field">
              Closing hour (1–23)
              <input
                type="number"
                name="close_hour"
                min={1}
                max={23}
                required
                defaultValue={court?.close_hour ?? 23}
              />
            </label>
          </div>
          <label className="field">
            Upload court photo
            <small>JPEG, PNG or WebP. Up to 5 MB and 20 megapixels.</small>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy || uploading}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setError(null);
                if (
                  !["image/jpeg", "image/png", "image/webp"].includes(
                    file.type,
                  ) ||
                  file.size > 5 * 1024 * 1024
                ) {
                  setError(
                    new Error("Choose a JPEG, PNG or WebP photo up to 5 MB."),
                  );
                  return;
                }
                setUploading(true);
                try {
                  const result = await api<{ image: string }>("/images", {
                    method: "POST",
                    headers: { "Content-Type": file.type },
                    body: file,
                  });
                  setPhoto(result.image);
                } catch (err) {
                  setError(err);
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
          {uploading && <p role="status">Uploading your photo…</p>}
          <img
            className="upload-preview"
            src={courtImage(photo)}
            alt="Court photo preview"
          />
          {photo.startsWith("/api/images/") ? (
            <p className="fine-print">
              Uploaded photo ready. Save your court to publish it.
            </p>
          ) : (
            <label className="field">
              Photo URL (images.unsplash.com)
              <input
                type="url"
                name="image"
                required
                value={photo}
                disabled={busy || uploading}
                onChange={(e) => setPhoto(e.target.value)}
              />
            </label>
          )}
          <label className="field">
            Amenities <small>Separate with commas; up to 8</small>
            <input
              name="amenities"
              maxLength={330}
              defaultValue={court?.amenities.join(", ")}
              placeholder="Parking, Floodlights, Changing rooms"
            />
          </label>
          {error ? <ErrorBox error={error} /> : null}
          <div className="modal-actions">
            <button
              className="button button-outline"
              type="button"
              onClick={close}
              disabled={busy || uploading}
            >
              Cancel
            </button>
            <button className="button button-dark" disabled={busy || uploading}>
              {busy ? "Saving…" : court ? "Save changes" : "Publish court"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

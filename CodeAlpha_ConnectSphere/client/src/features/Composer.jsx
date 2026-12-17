import { useState, useEffect } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Avatar } from "../components/common";
import { useSession } from "../context/session";
import { useAction } from "../hooks/data";
export function Upload({ name, label }) {
  const [file, set] = useState(),
    [url, preview] = useState();
  useEffect(() => {
    if (!file) {
      preview(null);
      return;
    }
    const src = URL.createObjectURL(file);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <div>
      <label className="upload">
        <ImagePlus />
        {label}
        <input
          ref={(el) => {
            if (el && !file) el.value = "";
          }}
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          name={name}
          onChange={(e) => {
            const f = e.target.files[0];
            if (f?.size > 5242880) {
              alert("Maximum size is 5 MB");
              e.target.value = "";
              set(null);
            } else set(f);
          }}
        />
      </label>
      {url && (
        <div className="relative">
          <img className="preview" src={url} alt="Preview" />
          <button
            type="button"
            aria-label="Remove image"
            className="remove"
            onClick={() => set(null)}
          >
            <X />
          </button>
        </div>
      )}
    </div>
  );
}
export default function Composer({ standalone }) {
  const { user, toast } = useSession(),
    a = useAction(),
    navigate = useNavigate(),
    [version, set] = useState(0);
  function submit(e) {
    e.preventDefault();
    a.mutate(["/posts", "POST", new FormData(e.target)], {
      onSuccess: () => {
        set((v) => v + 1);
        toast("Post published");
        if (standalone) navigate("/");
      },
    });
  }
  return (
    <form key={version} className="panel composer" onSubmit={submit}>
      <div className="flex gap-3">
        <Avatar u={user} />
        <textarea
          aria-label="Post content"
          name="content"
          maxLength={2000}
          placeholder="What’s on your mind?"
        />
      </div>
      <div className="flex justify-between items-start border-t border-stone-100 pt-3">
        <Upload name="media" label="Photo" />
        <button className="primary" disabled={a.isPending}>
          <Send />
          Post
        </button>
      </div>
    </form>
  );
}


import { useState } from "react";
import { refreshCheck } from "../restService";


export type Gadget = {
  id: string;
  title: string;
  image_file: string;
  content: string;
  image_url: string;
}

interface GadgetProps {
  gadgetDraft: Gadget | null;
  setGadgetDraft: React.Dispatch<React.SetStateAction<Gadget | null>>;
  gadgets: Gadget[];
  onSaveGadget: () => Promise<void>;
  onDeleteGadget: () => Promise<void>;
  previewUrl: string;
  onBrowseGadgetImg: () => Promise<void>;
}

export function GagdetComponent({ gadgetDraft, setGadgetDraft, gadgets,
  onSaveGadget, onDeleteGadget, previewUrl, onBrowseGadgetImg
 }: GadgetProps) {

  async function onAddGadget() {
    setGadgetDraft({
      id: "",
      title: "",
      content: "",
      image_file: "",
      image_url:""
    });
  }

  return (
    <>
      {gadgetDraft === null && (
        (
            <section className="check">
             <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">
                  Gadgets [{gadgets.length} item(s)]
                </h5>

                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() => void onAddGadget()}
                >
                  <i className="bi bi-plus-circle me-2"></i>
                  Add 
                </button>
              </div>

              {gadgets.map((gadget, index) => (
                <div className="card mb-3" 
                  key={gadget.id || index}
                  onDoubleClick={async() => {
                    //alert(`Gadget "${gadget.title}" double-clicked!`);
                    const response = await refreshCheck(); 
                    if ( response.ok )
                      setGadgetDraft(gadget);
                  }}
                >
                  <div className="d-flex align-items-start">
                    <img
                      src={gadget.image_url}
                      className="img-gadget"
                      alt={gadget.title}
                    />

                  <div className="card-body">
                      <h4 className="card-title">
                        {gadget.title}
                      </h4>

                      <p className="card-text">
                        {gadget.content.slice(0,50) + '...'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </section>
        )
      )}

      {gadgetDraft !== null && (
        (
        <section className="gadget-editor">

          {/* Header */}
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h4 className="mb-1">Edit Gadget</h4>
              <small className="text-muted">
                Update the gadget details and image
              </small>
            </div>

            <button
              type="button"
              className="btn btn-primary px-4"
              onClick={() => void onSaveGadget()}
            >
              <i className="bi bi-save me-2"></i>
              Save Gadget
            </button>

            <button
                type="button"
                className="btn btn-danger ms-2"
                onClick={() => void onDeleteGadget()}
              >
                Delete
            </button>

          </div>

          {/* Editor Card */}
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">

              <div className="row g-4">

                {/* Left: Image */}
                <div className="col-md-4">
                  <label className="form-label fw-semibold">
                    Gadget Image
                  </label>

                  <div className="gadget-image-preview">
                    <img
                      src={previewUrl || gadgetDraft.image_url}
                      alt={gadgetDraft.title || "Gadget"}
                      className="img-fluid"
                    />
                  </div>

                  
                  <label className="form-label fw-semibold mt-3">
                    Image File
                  </label>

                  <input
                    type="text"
                    className="form-control"
                    value={gadgetDraft.image_file ?? ""}
                    onChange={(e) =>
                      setGadgetDraft({
                        ...gadgetDraft,
                        image_file: e.target.value
                      })
                    }
                  />

                  <div className="d-flex justify-content-start mt-2">
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={() => void onBrowseGadgetImg()}
                    >
                      <i className="bi bi-folder2-open me-2"></i>
                      Browse...
                    </button>
                  </div>



                </div>

                {/* Right: Details */}
                <div className="col-md-8">

                  <div className="mb-4">
                    <label className="form-label fw-semibold">
                      Gadget Title
                    </label>

                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={gadgetDraft.title ?? ""}
                      onChange={(e) =>
                        setGadgetDraft({
                          ...gadgetDraft,
                          title: e.target.value
                        })
                      }
                      placeholder="Enter gadget title"
                    />
                  </div>

                  <div>
                    <label className="form-label fw-semibold">
                      Description / Content
                    </label>

                    <textarea
                      className="form-control"
                      rows={14}
                      value={gadgetDraft.content ?? ""}
                      onChange={(e) =>
                        setGadgetDraft({
                          ...gadgetDraft,
                          content: e.target.value
                        })
                      }
                      placeholder="Enter gadget content..."
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )
      )}
    </>
  );
}

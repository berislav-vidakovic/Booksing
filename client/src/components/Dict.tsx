
import { useState } from "react";

export type EngCroWord = {
  id: string;
  eng: string;
  cro: string;
  count: number;
}

interface DictProps {
  words: EngCroWord[];
  newEng: string;
  setNewEng: React.Dispatch<React.SetStateAction<string>>;
  newCro: string;
  setNewCro: React.Dispatch<React.SetStateAction<string>>;
  onAddWord: () => Promise<void>;
  onUpdateWord: (id: string, cro: string, eng: string) => Promise<void>;
  editingId: string | null;
  setEditingId: React.Dispatch<React.SetStateAction<string | null>>;
  onDeleteWord: (id: string) => Promise<void>;
}

export function Dict({ words, newEng, setNewEng, newCro, setNewCro,
  onAddWord, onUpdateWord, editingId, setEditingId, onDeleteWord
 }: DictProps) {

  const [editEng, setEditEng] = useState("");
  const [editCro, setEditCro] = useState("");
  
  const matchingWords = newEng.trim().length > 0
    ? words.filter(w =>
        w.eng.toLowerCase().startsWith(newEng.trim().toLowerCase())
      )
    : [];
    
  return (
    <section className="check">
      <h5>
        Dictionary ({words.length} words)
      </h5>
      <div className="mb-3">

        { (
          <div className="card p-3">
            <div className="mb-2">
              <label className="form-label">English</label>
              <input
                className="form-control"
                value={newEng}
                onChange={e => setNewEng(e.target.value)}
                placeholder="Type English word..."
                autoFocus
              />
            </div>

            {matchingWords.length > 0 && (
              <div className="list-group mb-3">
                {matchingWords.map(w => (
                  <div key={w.id} className="list-group-item">
                    <strong>{w.eng}</strong> — {w.cro}
                  </div>
                ))}
              </div>
            )}

            <div className="mb-2">
              <label className="form-label">Croatian</label>
              <input
                className="form-control"
                value={newCro}
                onChange={e => setNewCro(e.target.value)}
                placeholder="Croatian translation..."
              />
            </div>

            <button
              className="btn btn-success"
              disabled={!newEng.trim() || !newCro.trim()}
              onClick={onAddWord}
            >
              <i className="bi bi-plus-lg me-2"></i>
              Add word
            </button>
          </div>
        )}
      </div>
        <table className="table table-striped table-hover">
        <thead>
          <tr>
            <th>Nr</th>
            <th>English</th>
            <th>Croatian</th>
          </tr>
        </thead>

        <tbody>
          {words.map((item, index) => (
            <tr
              key={item.id}
              className={item.count > 1 ? "table-warning" : ""}
            >
              <td>{index + 1}</td>

              <td>
                {editingId === item.id ? (
                  <input
                    className="form-control form-control-sm"
                    value={editEng}
                    onChange={e => setEditEng(e.target.value)}
                  />
                ) : item.eng}
              </td>

              <td>
                {editingId === item.id ? (
                  <input
                    className="form-control form-control-sm"
                    value={editCro}
                    onChange={e => setEditCro(e.target.value)}
                  />
                ) : item.cro}
              </td>

              <td>
                {editingId === item.id ? (
                  <>
                    <button
                      className="btn btn-sm btn-success me-2"
                      onClick={() => onUpdateWord(item.id, editCro, editEng)}
                      title="Save"
                    >
                      <i className="bi bi-check-lg"></i>
                    </button>

                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => setEditingId(null)}
                      title="Cancel"
                    >
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="btn btn-sm btn-primary me-2"
                      onClick={async() => {                          
                        setEditingId(item.id);
                        setEditEng(item.eng);
                        setEditCro(item.cro);
                      }}
                      title="Edit"
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>

                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => onDeleteWord(item.id)}
                      title="Delete"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>

      </table>
    </section>
  );
}

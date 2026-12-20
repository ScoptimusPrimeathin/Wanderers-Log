// ===========================================================
// CONTENT EDITOR
// ===========================================================
// Schema-driven forms. No per-type code — everything comes from
// data/schemas.js.
//
// Text and number fields are LIVE-BOUND: typing writes straight
// into the draft without re-rendering, so the field keeps focus.
// Only structural changes (adding a list row, picking a
// reference) trigger a redraw.
// ===========================================================

function getSchemaTarget(schemaOrRef) {
  const map = { monsters: () => monsters, items: () => items, npcs: () => npcs,
                skills: () => skills, buildings: () => buildings, classes: () => classes,
                itemGroups: () => itemGroups,
                combatResources: () => combatResources,
                combatResourcesPlusHealth: () => combatResourcesPlusHealth,
                equipSlots: () => equipSlots,
                armourSkills: () => armourSkills,
                elements: () => elements,
                behaviourConditions: () => behaviourConditions,
                behaviourTargeting: () => behaviourTargeting,
                elementConditions: () => elementConditions };
  const key = typeof schemaOrRef === "string"
    ? (contentSchemas[schemaOrRef] ? contentSchemas[schemaOrRef].target : schemaOrRef)
    : schemaOrRef.target;
  return map[key] ? map[key]() : {};
}

// FUNCTION: renderEditor — router
function renderEditor() {
  if (state.editorPicker) { renderPicker(); return; }
  if (state.editorEntry) { renderEditorForm(); return; }
  if (state.editorType) { renderEditorList(); return; }
  renderEditorHome();
}

// FUNCTION: renderEditorHome
function renderEditorHome() {
  const handlers = {};
  const cards = Object.keys(contentSchemas).map((typeId) => {
    const schema = contentSchemas[typeId];
    const mine = Object.keys(state.customContent[schema.target] || {}).length;
    handlers["type:" + typeId] = () => {
      state.editorType = typeId; state.editorEntry = null; state.editorSearch = ""; render();
    };
    return `<div class="card available" data-action="type:${typeId}">
      <div class="card-head">
        <span class="card-title">${icon(schema.icon)}${esc(schema.label)}</span>
        ${mine > 0 ? `<span class="card-meta">${mine} yours</span>` : ""}
      </div>
    </div>`;
  }).join("");

  setSceneHtml(panel("Content Editor", cards, "scroll", "accent"),
    [], handlers);
}

// FUNCTION: renderEditorList
// Searchable and grouped, so a long list stays navigable.
function renderEditorList() {
  const schema = contentSchemas[state.editorType];
  const live = getSchemaTarget(schema);
  const handlers = {};
  const search = (state.editorSearch || "").toLowerCase();

  const matching = Object.keys(live).filter((id) => {
    if (!search) return true;
    return (live[id].name || id).toLowerCase().indexOf(search) !== -1;
  });

  // Group, then alphabetise within each group.
  const groups = {};
  matching.forEach((id) => {
    const g = schema.groupBy ? schema.groupBy(live[id]) : "All";
    if (!groups[g]) groups[g] = [];
    groups[g].push(id);
  });

  let html = searchBox("editorSearch", "Search " + schema.label.toLowerCase(), state.editorSearch);

  state.editorOpenLists = state.editorOpenLists || {};

  Object.keys(groups).sort().forEach((groupName, gi) => {
    // Categories start COLLAPSED. An item list with everything
    // expanded is unusable once there's real content in it.
    const key = state.editorType + ":" + groupName;
    if (state.editorOpenLists[key] === undefined) {
      state.editorOpenLists[key] = !!search; // a search opens everything
    }
    const open = state.editorOpenLists[key];
    handlers["list:" + gi] = () => {
      state.editorOpenLists[key] = !state.editorOpenLists[key];
      render();
    };

    const cards = groups[groupName]
      .sort((a, b) => (live[a].name || a).localeCompare(live[b].name || b))
      .map((id) => {
        const custom = isCustomEntry(state, schema.target, id);
        handlers["edit:" + id] = () => {
          state.editorEntry = id;
          state.editorDraft = JSON.parse(JSON.stringify(live[id]));
          render();
        };
        return `<div class="pick-row ${custom ? "mine" : ""}" data-action="edit:${id}">
          <span class="pick-name">${esc(live[id].name || id)}</span>
          ${custom ? '<span class="pick-tag">yours</span>' : ""}
        </div>`;
      }).join("");

    html += `<div class="group-head ${open ? "open" : ""}" data-action="list:${gi}">
      ${icon(open ? "arrowUp" : "arrowRight")}
      <span class="group-name">${esc(groupName)}</span>
      <span class="group-count">${groups[groupName].length}</span>
    </div>`;
    if (open) html += `<div class="group-body">${cards}</div>`;
  });

  if (matching.length === 0) html += panel("", prose("Nothing matches that."), "eye");

  setSceneHtml(html, [
    makeChoiceButton(`New ${schema.singular}`, () => {
      state.editorEntry = "__new__";
      state.editorDraft = buildDefaultDraft(schema);
      render();
    }, "primary")
  ], handlers);
}

// FUNCTION: searchBox
// A live-bound search input. Typing filters on the next redraw,
// which is triggered by the Search button rather than each
// keystroke, so focus is never stolen mid-word.
function searchBox(stateKey, placeholder, value) {
  return `<div class="search-box">
    ${icon("eye")}
    <input class="search-input" type="text" placeholder="${esc(placeholder)}"
      value="${esc(value || "")}" data-bind="${stateKey}" />
    <span class="search-go" data-action="doSearch">Go</span>
  </div>`;
}

function buildDefaultDraft(schema) {
  const draft = {};
  schema.fields.forEach((f) => {
    if (f.type === "list" || f.type === "multiref") draft[f.key] = [];
    else if (f.default !== undefined) draft[f.key] = f.default;
    else if (f.type === "number") draft[f.key] = 0;
    else if (f.type === "bool") draft[f.key] = false;
    else draft[f.key] = "";
  });
  return draft;
}

// FUNCTION: renderEditorForm
// Fields render grouped under headings, packed multiple to a row
// where `cols` says so.
function renderEditorForm() {
  // An unknown editor type (stale state, removed schema) returns
  // to the editor home rather than throwing.
  if (!contentSchemas[state.editorType]) {
    state.editorType = null;
    state.editorEntry = null; // else the router comes straight back here forever
    state.mode = "editor";
    render();
    return;
  }

  const schema = contentSchemas[state.editorType];
  const draft = state.editorDraft;
  const handlers = { doSearch: () => render() };

  // Bucket fields by their group, preserving declared order.
  const groups = [];
  schema.fields.forEach((field) => {
    // Fields only appear when they're relevant to what's being
    // made — a raw material has no worn bonuses, a sword has no
    // "restores health".
    if (field.showIf && draft[field.showIf.key] !== field.showIf.equals) return;
    if (field.showIfAny && field.showIfAny.in.indexOf(draft[field.showIfAny.key]) === -1) return;
    const name = field.group || "Details";
    let bucket = groups.find((g) => g.name === name);
    if (!bucket) { bucket = { name: name, fields: [] }; groups.push(bucket); }
    bucket.fields.push(field);
  });

  state.editorOpenGroups = state.editorOpenGroups || {};

  let html = "";
  groups.forEach((group, gi) => {
    // Sections start COLLAPSED and remember how you left them,
    // so a long form opens as a short list of headings.
    const groupKey = state.editorType + ":" + group.name;
    if (state.editorOpenGroups[groupKey] === undefined) {
      state.editorOpenGroups[groupKey] = gi === 0; // first section open
    }
    const open = state.editorOpenGroups[groupKey];
    handlers["group:" + gi] = () => {
      state.editorOpenGroups[groupKey] = !state.editorOpenGroups[groupKey];
      render();
    };

    let body = "";
    let row = [];
    const flushRow = () => {
      if (row.length === 0) return;
      body += `<div class="field-row">${row.join("")}</div>`;
      row = [];
    };
    group.fields.forEach((field) => {
      const rendered = renderField(field, draft, handlers, "editorDraft");
      if (field.cols && field.cols > 1) {
        row.push(`<div class="field-col cols-${field.cols}">${rendered}</div>`);
        if (row.length >= field.cols) flushRow();
      } else {
        flushRow();
        body += rendered;
      }
    });
    flushRow();

    const filled = group.fields.filter((f) => {
      const v = draft[f.key];
      return v !== "" && v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0);
    }).length;
    const incomplete = group.fields.some((f) => f.required &&
      (draft[f.key] === "" || draft[f.key] === undefined));

    html += `<div class="group-head ${open ? "open" : ""} ${incomplete ? "incomplete" : ""}"
      data-action="group:${gi}">
      ${icon(open ? "arrowUp" : "arrowRight")}
      <span class="group-name">${esc(group.name)}</span>
      <span class="group-count">${filled}/${group.fields.length}</span>
    </div>`;
    if (open) html += `<div class="group-body">${body}</div>`;
  });

  // --- Authoring warnings ---
  // Not errors: these save fine and behave predictably. They're
  // here because a skill that silently does nothing is the
  // hardest kind of content bug to notice in play.
  const warnings = collectWarnings(schema, draft);
  if (warnings.length > 0) {
    html += panel("Worth checking", warnings.map((w) =>
      `<div class="warn-line">${icon("warning")}${esc(w)}</div>`).join(""), "warning", "danger");
  }

  const buttons = [
    makeChoiceButton("Save", () => {
      // Required fields must actually be filled.
      const blank = schema.fields.filter((f) => f.required
        && (draft[f.key] === "" || draft[f.key] === undefined || draft[f.key] === null));
      if (blank.length > 0) {
        setSceneHtml(
          panel("Not finished yet", prose("These still need filling in:")
            + blank.map((f) => statRow("warning", f.label, "required", "danger")).join(""),
            "warning", "danger"),
          [makeChoiceButton("Back", () => render())]);
        return;
      }

      const entryId = state.editorEntry === "__new__"
        ? "custom_" + String(draft.name || draft.firstName || "thing").replace(/[^a-zA-Z0-9]/g, "") + "_" + Date.now().toString(36)
        : state.editorEntry;
      draft.id = entryId;
      if (draft.firstName && !draft.name) {
        draft.name = (draft.firstName + " " + (draft.lastName || "")).trim();
      }
      saveCustomEntry(state, schema.target, entryId, draft);
      state.editorEntry = null; state.editorDraft = null;
      saveToLocalStorage(); render();
    }, "primary")
  ];

  if (state.editorEntry !== "__new__" && isCustomEntry(state, schema.target, state.editorEntry)) {
    buttons.push(makeChoiceButton("Delete", () => {
      deleteCustomEntry(state, schema.target, state.editorEntry);
      state.editorEntry = null; saveToLocalStorage(); render();
    }, "danger"));
  }
  buttons.push();

  setSceneHtml(html, buttons, handlers);
}

// FUNCTION: renderField
// `path` is the dotted route to the object being edited, so list
// sub-fields bind correctly — that's what makes drop chances and
// background entries editable rather than display-only.
// FUNCTION: fieldAffectsVisibility
// Whether changing this field could show or hide OTHER fields.
// Only those need a full redraw — everything else can update in
// place, which is what stops the whole screen flashing on every
// tap. This is why the editor felt jumpy: a toggle that changes
// nothing structural was rebuilding the entire form.
function fieldAffectsVisibility(schema, fieldKey) {
  return schema.fields.some((f) =>
    (f.showIf && f.showIf.key === fieldKey) ||
    (f.showIfAny && f.showIfAny.key === fieldKey));
}

// FUNCTION: softUpdate
// Applies a change without re-rendering. Falls back to a full
// render only when the change could alter the form's shape.
function softUpdate(fieldKey, apply, repaint) {
  const schema = contentSchemas[state.editorType];
  apply();
  if (schema && fieldAffectsVisibility(schema, fieldKey)) {
    render();
  } else {
    repaint();
  }
}

function renderField(field, obj, handlers, path) {
  const value = obj[field.key];
  const bindPath = path + "." + field.key;
  const help = field.help ? `<div class="field-help">${esc(field.help)}</div>` : "";
  // Required fields are marked, and flagged when left blank —
  // previously nothing stopped you saving a nameless thing.
  const missing = field.required && (value === "" || value === undefined || value === null);
  const label = `<div class="field-label${missing ? " missing" : ""}">${esc(field.label)}${
    field.required ? '<span class="req">required</span>' : ""}</div>`;

  if (field.type === "number") {
    // Typed directly AND steppable.
    const nudge = (dir) => softUpdate(field.key, () => {
      const step = field.step || 1;
      obj[field.key] = clampNum(Number(obj[field.key]) + step * dir, field);
    }, () => {
      // Write straight into the input rather than redrawing.
      const node = document.querySelector(`[data-bind="${bindPath}"]`);
      if (node) node.value = obj[field.key];
    });
    handlers["inc:" + bindPath] = () => nudge(1);
    handlers["dec:" + bindPath] = () => nudge(-1);
    return `<div class="field">${label}
      <div class="field-stepper">
        <span class="stepper-btn" data-action="dec:${bindPath}">&minus;</span>
        <input class="stepper-input" type="number" value="${esc(String(value))}"
          data-bind="${bindPath}" data-bind-number="1" />
        <span class="stepper-btn" data-action="inc:${bindPath}">+</span>
      </div>${help}</div>`;
  }

  if (field.type === "bool") {
    handlers["toggle:" + bindPath] = () => softUpdate(field.key, () => {
      obj[field.key] = !obj[field.key];
    }, () => {
      const node = document.querySelector(`[data-action="toggle:${bindPath}"]`);
      if (node) {
        node.textContent = obj[field.key] ? "Yes" : "No";
        node.className = "field-toggle " + (obj[field.key] ? "on" : "");
      }
    });
    return `<div class="field">${label}
      <div class="field-toggle ${value ? "on" : ""}" data-action="toggle:${bindPath}">${value ? "Yes" : "No"}</div>
      ${help}</div>`;
  }

  if (field.type === "select") {
    let opts = "";
    (field.options || []).forEach((opt, i) => {
      handlers[`sel:${bindPath}:${i}`] = () => softUpdate(field.key, () => {
        obj[field.key] = opt;
      }, () => {
        (field.options || []).forEach((_, j) => {
          const node = document.querySelector(`[data-action="sel:${bindPath}:${j}"]`);
          if (node) node.className = "chip-option " + (j === i ? "on" : "");
        });
      });
      opts += `<span class="chip-option ${value === opt ? "on" : ""}" data-action="sel:${bindPath}:${i}">${esc(opt || "none")}</span>`;
    });
    return `<div class="field">${label}<div class="field-chips">${opts}</div>${help}</div>`;
  }

  if (field.type === "ref" || field.type === "multiref") {
    // Opens the searchable picker rather than dumping every
    // option inline — the thing that made long lists unusable.
    handlers["pick:" + bindPath] = () => {
      state.editorPicker = {
        bindPath: bindPath, ref: field.ref, multi: field.type === "multiref",
        label: field.label, filter: field.filter, search: ""
      };
      render();
    };
    const pool = getSchemaTarget(field.ref);
    const chosen = field.type === "multiref" ? (value || []) : (value ? [value] : []);
    const summary = chosen.length === 0
      ? "none chosen"
      : chosen.map((id) => (pool[id] && pool[id].name) || id).join(", ");
    return `<div class="field">${label}
      <div class="field-picker ${chosen.length ? "" : "empty"}" data-action="pick:${bindPath}">
        <span>${esc(summary)}</span>${icon("arrowRight")}
      </div>${help}</div>`;
  }

  if (field.type === "list") {
    let rows = "";
    (value || []).forEach((row, idx) => {
      const rowPath = bindPath + "." + idx;
      let sub = "";
      let inline = [];
      const flush = () => {
        if (inline.length) { sub += `<div class="field-row">${inline.join("")}</div>`; inline = []; }
      };
      field.of.forEach((subField) => {
        const rendered = renderField(subField, row, handlers, rowPath);
        if (subField.cols && subField.cols > 1) {
          inline.push(`<div class="field-col cols-${subField.cols}">${rendered}</div>`);
          if (inline.length >= subField.cols) flush();
        } else { flush(); sub += rendered; }
      });
      flush();

      handlers[`del:${bindPath}:${idx}`] = () => { obj[field.key].splice(idx, 1); render(); };

      // Reordering matters when a list is evaluated in order
      // (behaviour rules, skill effects), so entries can be moved.
      handlers[`up:${bindPath}:${idx}`] = () => {
        if (idx === 0) return;
        const arr = obj[field.key];
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        render();
      };
      handlers[`down:${bindPath}:${idx}`] = () => {
        const arr = obj[field.key];
        if (idx >= arr.length - 1) return;
        [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
        render();
      };

      // Plain-language read-back, when the schema supplies one.
      let summary = "";
      if (field.summarize) {
        try {
          const text = field.summarize(row);
          if (text) summary = `<div class="list-summary">${esc(text)}</div>`;
        } catch (err) { /* a half-filled row can't summarise yet */ }
      }

      rows += `<div class="list-entry">
        <div class="list-entry-head">
          <span>#${idx + 1}</span>
          <span class="list-move">
            <span data-action="up:${bindPath}:${idx}" class="${idx === 0 ? "off" : ""}">${icon("arrowUp")}</span>
            <span data-action="down:${bindPath}:${idx}" class="${idx >= (value || []).length - 1 ? "off" : ""}">${icon("arrowDown")}</span>
          </span>
          <span class="list-remove" data-action="del:${bindPath}:${idx}">&times;</span>
        </div>${summary}${sub}</div>`;
    });

    handlers["add:" + bindPath] = () => {
      const blank = {};
      field.of.forEach((s) => { blank[s.key] = s.default !== undefined ? s.default : (s.type === "number" ? 0 : ""); });
      if (!obj[field.key]) obj[field.key] = [];
      obj[field.key].push(blank);
      render();
    };
    return `<div class="field">${label}${rows}
      <div class="list-add" data-action="add:${bindPath}">+ add</div>${help}</div>`;
  }

  if (field.type === "longtext") {
    return `<div class="field">${label}
      <textarea class="field-input tall" data-bind="${bindPath}"
        placeholder="...">${esc(value || "")}</textarea>${help}</div>`;
  }

  return `<div class="field">${label}
    <input class="field-input" type="text" value="${esc(value || "")}" data-bind="${bindPath}" />
    ${help}</div>`;
}

// FUNCTION: collectWarnings
// Content that will load and run but probably won't do what the
// author intended. Currently: resources nobody can hold.
function collectWarnings(schema, draft) {
  const out = [];
  if (schema.id !== "skills") return out;

  const ownerOf = (resId) => combatResources[resId] && combatResources[resId].classId;
  const owners = [];

  (draft.costs || []).concat(draft.generates || []).forEach((entry) => {
    if (entry.resource && ownerOf(entry.resource)) owners.push(ownerOf(entry.resource));
  });

  // A skill referencing two different classes' resources can
  // never be used by anyone — nobody carries both.
  const distinct = owners.filter((c, i) => owners.indexOf(c) === i);
  if (distinct.length > 1) {
    out.push("This uses resources from more than one trade. No single character carries both, so at least one will never apply.");
  }

  (draft.effects || []).forEach((eff) => {
    if (eff.kind === "drain" && eff.into && eff.into !== "health") {
      const owner = ownerOf(eff.into);
      if (owner && distinct.length > 0 && distinct.indexOf(owner) === -1) {
        out.push(`Drains into ${eff.into}, which only the ${classes[owner].name} carries — for anyone else this effect does nothing.`);
      } else if (owner) {
        out.push(`Only the ${classes[owner].name} can hold ${eff.into}. For anyone else the drain does nothing and the rest of the skill still fires.`);
      }
    }
    if (eff.kind === "damage" && draft.side === "enemy" && eff.scalesFrom
        && ["heat","supply","insight","grit","marks","yield"].indexOf(eff.scalesFrom) !== -1) {
      out.push("Creatures have no class resources to scale from.");
    }
  });

  if (draft.side === "enemy" && (draft.costs || []).length > 0) {
    out.push("Creatures carry no resources, so this cost will never be paid.");
  }
  return out;
}

function clampNum(n, field) {
  const rounded = Math.round(n * 100) / 100;
  if (field.min !== undefined && rounded < field.min) return field.min;
  if (field.max !== undefined && rounded > field.max) return field.max;
  return rounded;
}

// FUNCTION: renderPicker
// The searchable, alphabetised, described chooser used for every
// reference field — with the option to create a new entry inline
// rather than backing out to make one first.
function renderPicker() {
  const picker = state.editorPicker;
  const pool = getSchemaTarget(picker.ref);
  const handlers = { doSearch: () => render() };
  const search = (picker.search || "").toLowerCase();

  const current = getBoundValue(picker.bindPath);
  const chosen = picker.multi ? (current || []) : (current ? [current] : []);

  let ids = Object.keys(pool).filter((id) => {
    if (picker.filter && pool[id][picker.filter.key] !== picker.filter.equals) return false;
    if (!search) return true;
    return ((pool[id].name || id) + " " + (pool[id].description || "")).toLowerCase().indexOf(search) !== -1;
  }).sort((a, b) => (pool[a].name || a).localeCompare(pool[b].name || b));

  const rows = ids.map((id) => {
    handlers["choose:" + id] = () => {
      if (picker.multi) {
        const list = getBoundValue(picker.bindPath) || [];
        const at = list.indexOf(id);
        if (at === -1) list.push(id); else list.splice(at, 1);
        setBoundValue(picker.bindPath, list);
      } else {
        setBoundValue(picker.bindPath, id);
        state.editorPicker = null;
      }
      render();
    };
    const on = chosen.indexOf(id) !== -1;
    const desc = pool[id].description || pool[id].role || "";
    return `<div class="pick-row ${on ? "on" : ""}" data-action="choose:${id}">
      <div class="pick-main">
        <span class="pick-name">${esc(pool[id].name || id)}</span>
        ${desc ? `<span class="pick-desc">${esc(desc)}</span>` : ""}
      </div>
      ${on ? icon("check") : ""}
    </div>`;
  }).join("");

  let html = searchBox("editorPicker.search", "Search", picker.search);
  html += panel(picker.label, rows || prose("Nothing matches."), "arrowRight", "accent");

  const buttons = [];
  // Making a new one without losing your place — the editor
  // remembers what you were doing and returns here after.
  if (contentSchemasByTarget(picker.ref)) {
    buttons.push(makeChoiceButton(`Create a new one instead`, () => {
      const schema = contentSchemasByTarget(picker.ref);
      state.editorReturn = { type: state.editorType, entry: state.editorEntry,
        draft: state.editorDraft, picker: picker };
      state.editorType = schema.id;
      state.editorEntry = "__new__";
      state.editorDraft = buildDefaultDraft(schema);
      state.editorPicker = null;
      render();
    }));
  }
  buttons.push(makeChoiceButton("Done", () => { state.editorPicker = null; render(); }, "primary"));

  setSceneHtml(html, buttons, handlers);
}

function contentSchemasByTarget(target) {
  const key = Object.keys(contentSchemas).find((k) => contentSchemas[k].target === target);
  return key ? contentSchemas[key] : null;
}

function getBoundValue(path) {
  const parts = path.split(".");
  let target = state;
  for (let i = 0; i < parts.length; i++) {
    if (target === undefined || target === null) return undefined;
    target = target[parts[i]];
  }
  return target;
}

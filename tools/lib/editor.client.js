(function () {
  "use strict";

  var PAYLOAD = window.__BATCH_PAYLOAD__;
  var HASH = window["hash-it"] && window["hash-it"].hash;

  if (!PAYLOAD || !HASH) {
    document.body.innerHTML = "<p>This page failed to initialise.</p>";
    return;
  }

  var STORAGE_KEY = "dailyhands/batch/" + PAYLOAD.batch + "/v1";

  // --- App helpers, replicated exactly from app/utils/helpers.ts ----------

  function generateId(rootWord) {
    if (!rootWord) return "";
    var ID_LENGTH = 6;
    var hashString = HASH(rootWord).toString();
    var firstBlock = rootWord
      .substring(0, 3)
      .replace(/[-_]/g, " ")
      .trim();
    var alphaLength = ID_LENGTH - firstBlock.length;
    var segmentLength = hashString.length / alphaLength;
    var secondBlock = "";
    for (var i = 0; i < alphaLength; i++) {
      var start = i * segmentLength;
      var end = start + segmentLength;
      var segment = hashString.substring(start, end);
      var value = parseInt(segment);
      secondBlock += String.fromCharCode(97 + (value % 26));
    }
    return (firstBlock + secondBlock).toUpperCase();
  }

  function normalise(text) {
    return text
      .replace(/\s*\([^)]*\)/g, "")
      .replace(/[-_]/g, " ")
      .replace(/['’.,\/#!$%\^&\*;:{}=`~()]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function slug(name) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // --- Existing data for collision checks --------------------------------

  var existingNameSet = new Set(
    PAYLOAD.existing.names.map(function (name) {
      return name.toLowerCase();
    }),
  );
  var existingBaseSet = new Set(PAYLOAD.existing.bases);
  var existingNormalised = new Map();
  var existingId = new Map();

  PAYLOAD.existing.names.forEach(function (name) {
    var key = normalise(name);
    if (!existingNormalised.has(key)) existingNormalised.set(key, []);
    existingNormalised.get(key).push(name);
    existingId.set(generateId(name), name);
  });

  var TAGS = PAYLOAD.existing.tags;
  var targets = PAYLOAD.targets
    .slice()
    .sort(function (a, b) {
      return a.word
        .toLowerCase()
        .localeCompare(b.word.toLowerCase(), "en", { sensitivity: "base" });
    });

  // --- State --------------------------------------------------------------

  var cards = {};
  var exportedAt = null;
  var changedAt = null;
  var cardByParam = {};

  function defaultsFor(target) {
    return {
      include: !target.empty && !target.error,
      name: target.defaultName,
      base: target.defaultBase,
      baseTouched: false,
      tags: [],
      note: "",
      choice: "",
      reviewed: false,
    };
  }

  function loadState() {
    var saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch (error) {
      saved = null;
    }
    var savedCards = (saved && saved.cards) || {};

    targets.forEach(function (target) {
      var base = defaultsFor(target);
      var savedCard = savedCards[target.param];
      if (savedCard) {
        Object.keys(base).forEach(function (key) {
          if (savedCard[key] !== undefined) base[key] = savedCard[key];
        });
        if (!Array.isArray(base.tags)) base.tags = [];
        if (typeof base.name !== "string") base.name = target.defaultName;
        if (typeof base.base !== "string") base.base = target.defaultBase;
      }
      cards[target.param] = base;
    });

    if (saved) {
      exportedAt = saved.exportedAt || null;
      changedAt = saved.changedAt || null;
    }
  }

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          cards: cards,
          exportedAt: exportedAt,
          changedAt: changedAt,
        }),
      );
    } catch (error) {
      console.warn("Could not save to localStorage", error);
    }
  }

  function touch() {
    changedAt = new Date().toISOString();
    save();
    refresh();
  }

  // --- Validation ---------------------------------------------------------

  function validate() {
    var included = targets.filter(function (target) {
      return cards[target.param].include && !target.empty && !target.error;
    });

    var nameCount = new Map();
    var baseCount = new Map();
    var idCount = new Map();
    var answerCount = new Map();

    included.forEach(function (target) {
      var card = cards[target.param];
      var name = card.name.trim();
      var nameKey = name.toLowerCase();
      nameCount.set(nameKey, (nameCount.get(nameKey) || 0) + 1);
      baseCount.set(card.base, (baseCount.get(card.base) || 0) + 1);
      var id = generateId(name);
      idCount.set(id, (idCount.get(id) || 0) + 1);
      var answer = normalise(name);
      answerCount.set(answer, (answerCount.get(answer) || 0) + 1);
    });

    var errors = new Map();
    var warnings = new Map();

    included.forEach(function (target) {
      var card = cards[target.param];
      var name = card.name.trim();
      var nameKey = name.toLowerCase();
      var listErrors = [];
      var listWarnings = [];

      if (!name) {
        listErrors.push("Name is empty.");
      } else if (existingNameSet.has(nameKey)) {
        listErrors.push("Name duplicates an existing entry.");
      } else if ((nameCount.get(nameKey) || 0) > 1) {
        listErrors.push("Name is used by another card.");
      }

      if (!/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(card.base)) {
        listErrors.push(
          "Base must be lowercase letters/digits separated by single underscores.",
        );
      } else if (existingBaseSet.has(card.base)) {
        listErrors.push("Base collides with an existing image base.");
      } else if ((baseCount.get(card.base) || 0) > 1) {
        listErrors.push("Base is used by another card.");
      }

      var id = generateId(name);
      if (existingId.has(id)) {
        listErrors.push('ID ' + id + " collides with " + existingId.get(id) + ".");
      } else if ((idCount.get(id) || 0) > 1) {
        listErrors.push("ID " + id + " is shared with another card.");
      }

      var answer = normalise(name);
      if (existingNormalised.has(answer)) {
        listWarnings.push(
          'Answer "' +
            answer +
            '" also matches existing ' +
            existingNormalised.get(answer).join(", ") +
            ".",
        );
      }
      if ((answerCount.get(answer) || 0) > 1) {
        listWarnings.push('Answer "' + answer + '" is shared with another new card.');
      }

      errors.set(target.param, listErrors);
      warnings.set(target.param, listWarnings);
    });

    return { errors: errors, warnings: warnings };
  }

  // --- Rendering ----------------------------------------------------------

  var container = document.getElementById("cards");
  var statusEl = document.getElementById("status");
  var problemsEl = document.getElementById("problems");

  function previewHtml(target) {
    if (target.empty) {
      return '<div class="empty-note">The site page for this word is empty — there is no sign to add.</div>';
    }
    if (target.error) {
      return (
        '<div class="empty-note error">Fetch failed: ' +
        escapeHtml(target.error) +
        "</div>"
      );
    }
    return (
      '<div class="previews">' +
      target.variants
        .map(function (variant) {
          var stillPane = variant.stillFile
            ? '<div class="pane"><img class="still" loading="lazy" decoding="async" src="' +
              PAYLOAD.previewBase +
              "/" +
              variant.stillFile +
              '" alt="' +
              escapeHtml(variant.label) +
              ' Step 1"><span>Step 1 · ' +
              variant.stillFile.split(".").pop().toUpperCase() +
              "</span></div>"
            : '<div class="pane no-still"><span>no Step 1</span></div>';
          return (
            '<figure><div class="pair"><div class="pane"><img loading="lazy" decoding="async" src="' +
            PAYLOAD.previewBase +
            "/" +
            variant.gifFile +
            '" alt="' +
            escapeHtml(variant.label) +
            '"><span>GIF</span></div>' +
            stillPane +
            '</div><figcaption><strong>' +
            escapeHtml(variant.label) +
            "</strong></figcaption></figure>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function variantsHtml(target) {
    if (target.empty || target.error) return "";
    var card = cards[target.param];

    if (target.variants.length === 1) {
      return (
        '<p class="single-variant">Only variant: <strong>' +
        escapeHtml(target.variants[0].label) +
        "</strong></p>"
      );
    }

    var group = "choice-" + target.param.replace(/[^A-Za-z0-9]+/g, "_");
    var options = target.variants
      .map(function (variant) {
        return (
          '<label><input type="radio" name="' +
          group +
          '" value="' +
          escapeHtml(variant.label) +
          '"' +
          (card.choice === variant.label ? " checked" : "") +
          "> " +
          escapeHtml(variant.label) +
          "</label>"
        );
      })
      .join("");
    options +=
      '<label><input type="radio" name="' +
      group +
      '" value="__auto__"' +
      (card.choice === "__auto__" ? " checked" : "") +
      "> No preference (use the first variant)</label>";

    return (
      '<fieldset class="variants"><legend>Choose a variant</legend>' +
      options +
      "</fieldset>"
    );
  }

  function tagsHtml(target) {
    var card = cards[target.param];
    var chips = TAGS.map(function (tag) {
      return (
        '<button type="button" class="chip' +
        (card.tags.indexOf(tag) !== -1 ? " active" : "") +
        '" data-tag="' +
        escapeHtml(tag) +
        '">' +
        escapeHtml(tag) +
        "</button>"
      );
    }).join("");
    return (
      '<div class="tags-row"><span class="field-label">Tags</span>' +
      chips +
      '<input type="text" data-field="tags" value="' +
      escapeHtml(card.tags.join(", ")) +
      '" placeholder="custom tags, comma separated"></div>'
    );
  }

  function buildCard(target, letter) {
    var card = cards[target.param];
    var article = document.createElement("article");
    article.className = "card";
    article.dataset.param = target.param;
    article.dataset.letter = letter;

    var badge = target.empty
      ? '<span class="badge warn">site page empty</span>'
      : target.error
        ? '<span class="badge error">fetch failed</span>'
        : '<span class="badge">' +
          target.variants.length +
          " variant" +
          (target.variants.length === 1 ? "" : "s") +
          "</span>";

    article.innerHTML =
      "<header><h3>" +
      escapeHtml(target.word) +
      "</h3>" +
      badge +
      '<a href="' +
      escapeHtml(target.link) +
      '" target="_blank" rel="noreferrer">site ↗</a></header>' +
      previewHtml(target) +
      '<div class="fields">' +
      '<label class="chk"><input type="checkbox" data-field="include"' +
      (card.include ? " checked" : "") +
      "> Include</label>" +
      '<label class="name-field">Name <input type="text" data-field="name" value="' +
      escapeHtml(card.name) +
      '"></label>' +
      '<span class="id" data-id title="Generated from the name">' +
      escapeHtml(generateId(card.name.trim())) +
      "</span>" +
      '<label class="base-field">Base <input type="text" data-field="base" value="' +
      escapeHtml(card.base) +
      '"></label>' +
      '<button type="button" data-action="reset-base" title="Derive the base from the name">Reset</button>' +
      "</div>" +
      variantsHtml(target) +
      tagsHtml(target) +
      '<label class="note-field">Note <textarea data-field="note" rows="2" placeholder="Optional — I read every note">' +
      escapeHtml(card.note) +
      "</textarea></label>" +
      '<label class="chk reviewed-chk"><input type="checkbox" data-field="reviewed"' +
      (card.reviewed ? " checked" : "") +
      "> Reviewed</label>" +
      '<div class="issues" data-issues></div>';

    cardByParam[target.param] = article;
    return article;
  }

  function buildSections() {
    var sections = {};
    targets.forEach(function (target) {
      var first = target.word.charAt(0);
      var letter = /[a-z]/i.test(first) ? first.toUpperCase() : "#";
      if (!sections[letter]) sections[letter] = [];
      sections[letter].push(target);
    });

    Object.keys(sections)
      .sort()
      .forEach(function (letter) {
        var section = document.createElement("section");
        section.className = "section";

        var header = document.createElement("div");
        header.className = "section-header";
        header.innerHTML =
          "<h2>" +
          escapeHtml(letter) +
          '</h2><span class="section-count">' +
          sections[letter].length +
          ' words</span><button type="button" class="looks-good">Looks good</button>';

        var grid = document.createElement("div");
        grid.className = "grid";
        sections[letter].forEach(function (target) {
          grid.appendChild(buildCard(target, letter));
        });

        section.appendChild(header);
        section.appendChild(grid);
        container.appendChild(section);
      });
  }

  function parseTags(value) {
    var seen = {};
    return value
      .split(",")
      .map(function (tag) {
        return tag.trim().toLowerCase();
      })
      .filter(function (tag) {
        if (!tag || seen[tag]) return false;
        seen[tag] = true;
        return true;
      });
  }

  function syncTags(article, card) {
    article.querySelectorAll(".chip").forEach(function (chip) {
      chip.classList.toggle("active", card.tags.indexOf(chip.dataset.tag) !== -1);
    });
    var input = article.querySelector('[data-field="tags"]');
    if (input && document.activeElement !== input) {
      input.value = card.tags.join(", ");
    }
  }

  function refresh() {
    var result = validate();

    targets.forEach(function (target) {
      var card = cardByParam[target.param];
      if (!card) return;
      var state = cards[target.param];
      var listErrors = result.errors.get(target.param) || [];
      var listWarnings = result.warnings.get(target.param) || [];
      var issues = card.querySelector("[data-issues]");

      issues.innerHTML =
        listErrors
          .map(function (text) {
            return '<div class="issue error">' + escapeHtml(text) + "</div>";
          })
          .join("") +
        listWarnings
          .map(function (text) {
            return '<div class="issue warning">' + escapeHtml(text) + "</div>";
          })
          .join("");

      card.classList.toggle("has-error", listErrors.length > 0);
      card.classList.toggle("excluded", !state.include);
      card.dataset.reviewed = state.reviewed ? "true" : "false";
      card.dataset.included = state.include ? "true" : "false";
    });

    updateStatus();
  }

  function updateStatus() {
    var reviewed = 0;
    var included = 0;
    var errors = 0;

    targets.forEach(function (target) {
      var state = cards[target.param];
      if (state.reviewed) reviewed++;
      if (state.include) included++;
    });

    var result = validate();
    result.errors.forEach(function (list) {
      errors += list.length;
    });

    var exportText = "Not exported yet.";
    if (exportedAt) {
      exportText = "Exported " + new Date(exportedAt).toLocaleString() + ".";
      if (changedAt && changedAt > exportedAt) {
        exportText += " ⚠ changes since that export.";
      }
    }

    statusEl.innerHTML =
      "Reviewed <strong>" +
      reviewed +
      "/" +
      targets.length +
      "</strong> · Included <strong>" +
      included +
      "</strong>" +
      (errors ? ' · <span class="status-error">' + errors + " issue(s)</span>" : "") +
      " · " +
      escapeHtml(exportText);
  }

  // --- Events -------------------------------------------------------------

  container.addEventListener("input", function (event) {
    var article = event.target.closest(".card");
    if (!article) return;
    var card = cards[article.dataset.param];
    var field = event.target.dataset.field;

    if (field === "name") {
      card.name = event.target.value;
      if (!card.baseTouched) {
        card.base = slug(card.name);
        var baseInput = article.querySelector('[data-field="base"]');
        if (baseInput) baseInput.value = card.base;
      }
      var idEl = article.querySelector("[data-id]");
      if (idEl) idEl.textContent = generateId(card.name.trim());
    } else if (field === "base") {
      card.base = event.target.value;
      card.baseTouched = true;
    } else if (field === "tags") {
      card.tags = parseTags(event.target.value);
      syncTags(article, card);
    } else if (field === "note") {
      card.note = event.target.value;
    } else {
      return;
    }

    touch();
  });

  container.addEventListener("change", function (event) {
    var article = event.target.closest(".card");
    if (!article) return;
    var card = cards[article.dataset.param];
    var field = event.target.dataset.field;

    if (field === "include") {
      card.include = event.target.checked;
    } else if (field === "reviewed") {
      card.reviewed = event.target.checked;
    } else if (event.target.name && event.target.name.indexOf("choice-") === 0) {
      card.choice = event.target.value;
    } else {
      return;
    }

    touch();
  });

  container.addEventListener("click", function (event) {
    var action = event.target.closest("[data-action]");
    if (action && action.dataset.action === "reset-base") {
      var article = action.closest(".card");
      var card = cards[article.dataset.param];
      card.baseTouched = false;
      card.base = slug(card.name);
      article.querySelector('[data-field="base"]').value = card.base;
      touch();
      return;
    }

    var chip = event.target.closest(".chip");
    if (chip) {
      var chipArticle = chip.closest(".card");
      var chipCard = cards[chipArticle.dataset.param];
      var tag = chip.dataset.tag;
      var index = chipCard.tags.indexOf(tag);
      if (index === -1) chipCard.tags.push(tag);
      else chipCard.tags.splice(index, 1);
      syncTags(chipArticle, chipCard);
      touch();
      return;
    }

    var looksGood = event.target.closest(".looks-good");
    if (looksGood) {
      var section = looksGood.closest(".section");
      section.querySelectorAll(".card").forEach(function (cardEl) {
        cards[cardEl.dataset.param].reviewed = true;
        var checkbox = cardEl.querySelector('[data-field="reviewed"]');
        if (checkbox) checkbox.checked = true;
      });
      touch();
      updateStatus();
    }
  });

  // --- Filters ------------------------------------------------------------

  var filterButtons = document.querySelectorAll("[data-filter]");
  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      filterButtons.forEach(function (other) {
        other.classList.toggle("active", other === button);
      });
      document.body.dataset.filter = button.dataset.filter;
    });
  });

  // --- Export -------------------------------------------------------------

  function collectProblems() {
    var result = validate();
    var problems = [];

    targets.forEach(function (target) {
      var state = cards[target.param];
      if (!state.reviewed) {
        problems.push(target.word + " — not marked reviewed.");
      }
      if (!state.include) return;

      if (target.empty) {
        problems.push(target.word + " — cannot include: site page is empty.");
        return;
      }
      if (target.error) {
        problems.push(target.word + " — cannot include: page fetch failed.");
        return;
      }
      if (target.variants.length > 1 && !state.choice) {
        problems.push(target.word + " — choose a variant or No preference.");
      }
      (result.errors.get(target.param) || []).forEach(function (text) {
        problems.push(target.word + " — " + text);
      });
    });

    return problems;
  }

  function buildExport() {
    var exported = new Date().toISOString();
    return {
      version: 1,
      flow: "batch",
      batch: PAYLOAD.batch,
      generatedAt: PAYLOAD.generatedAt,
      exportedAt: exported,
      targetsSource: "sign-images/batches/" + PAYLOAD.batch + "/targets.json",
      cards: targets.map(function (target) {
        var state = cards[target.param];
        var variant = "";
        var variantAuto = false;
        if (target.variants.length === 1) {
          variant = target.variants[0].label;
        } else if (state.choice === "__auto__") {
          variantAuto = true;
        } else if (state.choice) {
          variant = state.choice;
        }
        return {
          word: target.word,
          param: target.param,
          link: target.link,
          empty: !!target.empty,
          include: !!state.include,
          name: state.name.trim(),
          base: state.base,
          id: generateId(state.name.trim()),
          tags: state.tags.slice(),
          variant: variant,
          variantAuto: variantAuto,
          note: state.note,
          reviewed: !!state.reviewed,
          variants: target.variants.map(function (item) {
            return item.label;
          }),
        };
      }),
    };
  }

  function showProblems(problems) {
    problemsEl.hidden = false;
    problemsEl.innerHTML =
      '<div class="problems-title">Cannot export yet — ' +
      problems.length +
      " item(s) need attention.</div><ul>" +
      problems
        .slice(0, 40)
        .map(function (text) {
          return "<li>" + escapeHtml(text) + "</li>";
        })
        .join("") +
      "</ul>" +
      (problems.length > 40
        ? "<p>…and " + (problems.length - 40) + " more.</p>"
        : "") +
      '<button type="button" id="close-problems">Close</button>';
    document.getElementById("close-problems").addEventListener("click", function () {
      problemsEl.hidden = true;
    });
  }

  function finishExport(exported) {
    exportedAt = exported.exportedAt;
    changedAt = null;
    save();
    refresh();
  }

  function download(exported) {
    var text = JSON.stringify(exported, null, 2);
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = PAYLOAD.batch + "-insertions.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    finishExport(exported);
  }

  document.getElementById("export-btn").addEventListener("click", function () {
    problemsEl.hidden = true;
    var problems = collectProblems();
    if (problems.length) {
      showProblems(problems);
      return;
    }
    download(buildExport());
  });

  document.getElementById("copy-btn").addEventListener("click", function () {
    problemsEl.hidden = true;
    var problems = collectProblems();
    if (problems.length) {
      showProblems(problems);
      return;
    }
    var exported = buildExport();
    var text = JSON.stringify(exported, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          finishExport(exported);
          showProblems(["(Copied to clipboard.)"]);
          problemsEl.querySelector(".problems-title").textContent =
            "Copied " + text.length + " characters to the clipboard.";
          var list = problemsEl.querySelector("ul");
          if (list) list.remove();
        },
        function () {
          fallbackCopy(text, exported);
        },
      );
    } else {
      fallbackCopy(text, exported);
    }
  });

  function fallbackCopy(text, exported) {
    var area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      finishExport(exported);
      showProblems(["Copied to clipboard."]);
      problemsEl.querySelector(".problems-title").textContent =
        "Copied " + text.length + " characters to the clipboard.";
      var list = problemsEl.querySelector("ul");
      if (list) list.remove();
    } catch (error) {
      showProblems(["Copy failed — use Export to download the file instead."]);
    }
    area.remove();
  }

  // --- Boot ---------------------------------------------------------------

  loadState();
  buildSections();
  refresh();

  // Small read/write handle for debugging and for verifying the sheet without
  // triggering a download. Not used by the UI.
  window.__batchDebug = {
    cards: cards,
    targets: targets,
    validate: validate,
    collectProblems: collectProblems,
    buildExport: buildExport,
    save: save,
  };
})();

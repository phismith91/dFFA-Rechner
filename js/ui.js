/**
 * UI-Komponenten für die dFFA Rechner Anwendung
 * Alle Rendering-Logik für die Benutzeroberfläche
 */

class dFFAUI {
  constructor(calculator) {
    this.calculator = calculator;
  }

  /**
   * Rendert das Varianten-Dropdown (dFFA/dJFFA Auswahl)
   * @param {string} selectedVariant - Aktuell ausgewählte Variante ('dFFA' oder 'dJFFA')
   * @param {string} id - ID für das Select-Element
   * @returns {string} HTML
   */
  renderVariantSelect(selectedVariant = 'dFFA', id = 'variantSelect') {
    return `
      <div class="form-group variant-selector">
        <label for="${id}">System auswählen</label>
        <select id="${id}" class="variant-select" onchange="handleVariantChange(this.value)">
          <option value="dFFA" ${selectedVariant === 'dFFA' ? 'selected' : ''}>
            dFFA (Erwachsene, ab 18 Jahre)
          </option>
          <option value="dJFFA" ${selectedVariant === 'dJFFA' ? 'selected' : ''}>
            dJFFA (Jugend, 10 bis 17 Jahre)
          </option>
        </select>
      </div>
    `;
  }

  /**
   * Rendert eine Info-Modal für Disziplin-Beschreibung
   * @param {string} title - Titel der Disziplin
   * @param {string} description - Beschreibung
   * @returns {string} HTML
   */
  renderInfoButton(title, description) {
    return `
      <button class="info-btn"
              data-modal-title="${this.escapeHtml(title)}"
              data-modal-content="${this.escapeHtml(description)}"
              aria-label="Info zu ${this.escapeHtml(title)} anzeigen"
              onclick="showModal(this.dataset.modalTitle, this.dataset.modalContent)">
        ${this.icon('info')}
      </button>
    `;
  }

  /**
   * Linien-Icon aus dem SVG-Sprite in index.html
   * @param {string} name - Symbolname ohne "i-"
   * @returns {string} SVG
   */
  icon(name) {
    return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  }

  /**
   * Kategorien mit der schwächsten Wertung. Sie bestimmt das Gesamtabzeichen.
   * @param {Object} badges - { ausdauer, kraft, koordination } mit 'gold' | 'silber' | 'bronze' | null
   * @returns {string[]} Leer, wenn alle drei dieselbe Stufe erreicht haben
   */
  limitingCategories(badges) {
    const rank = { bronze: 1, silber: 2, gold: 3 };
    const entries = Object.entries(badges).map(([key, badge]) => [key, rank[badge] || 0]);
    const min = Math.min(...entries.map(e => e[1]));
    if (entries.every(e => e[1] === min)) return [];
    return entries.filter(e => e[1] === min).map(e => e[0]);
  }

  /**
   * Wertung als Text mit Metallmarke
   * @param {string|null} badge - 'gold' | 'silber' | 'bronze' | null
   * @returns {string} HTML
   */
  renderRating(badge) {
    return badge
      ? `<span class="rating" data-level="${badge}">${this.capitalizeFirst(badge)}</span>`
      : '<span class="rating" data-level="none">Nicht bestanden</span>';
  }

  /**
   * Erstellt einen Modal-Dialog
   * @param {string} title - Titel
   * @param {string} content - Inhalt
   */
  showModal(title, content) {
    const modal = document.getElementById('infoModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalContent = document.getElementById('modalContent');

    modalTitle.textContent = title;
    modalContent.innerHTML = this.formatModalContent(content);
    modal.showModal();
  }

  /**
   * Schließt den Modal-Dialog
   */
  closeModal() {
    document.getElementById('infoModal').close();
  }

  /**
   * Rendert die Anforderungstabelle
   * @param {string} ageGroup - Altersklasse
   * @param {Array} selectedDisciplines - Ausgewählte Disziplinen
   * @returns {string} HTML
   */
  renderRequirementsTable(ageGroup, selectedDisciplines = null) {
    const requirements = this.calculator.getAllRequirements(ageGroup, selectedDisciplines);
    const levels = ['bronze', 'silber', 'gold'];
    let html = `
      <table class="wertung">
        <thead>
          <tr>
            <th scope="col">Disziplin</th>
            ${levels.map(l => `<th scope="col" class="num" data-level="${l}">${this.capitalizeFirst(l)}</th>`).join('')}
          </tr>
        </thead>
    `;

    for (const [category, disciplines] of Object.entries(requirements)) {
      html += `
        <tbody>
          <tr class="wertung-group"><th scope="colgroup" colspan="4">${this.icon(category)}${this.calculator.getCategoryInfo(category).name}</th></tr>
      `;

      for (const data of Object.values(disciplines)) {
        const cells = levels.map(level => {
          const value = data.anforderungen[level];
          return value
            ? `<td class="num"><span class="metal" data-level="${level}">${this.calculator.formatValue(value, data.einheit)}</span></td>`
            : '<td class="num"><span class="metal empty">—</span></td>';
        }).join('');

        html += `
          <tr>
            <th scope="row"><span class="discipline">${data.name}${this.renderInfoButton(data.name, data.beschreibung)}</span></th>
            ${cells}
          </tr>
        `;
      }

      html += '</tbody>';
    }

    return html + '</table>';
  }

  /**
   * Rendert ein Dropdown zur Disziplinauswahl
   * @param {string} category - Kategorie
   * @param {string} selectedValue - Ausgewählter Wert
   * @param {string} id - Element-ID
   * @returns {string} HTML
   */
  renderDisciplineSelect(category, selectedValue = '', id = '') {
    const disciplines = this.calculator.getDisciplines(category);
    const categoryInfo = this.calculator.getCategoryInfo(category);

    let html = `
      <select id="${id}" class="discipline-select" onchange="handleDisciplineChange('${category}', '${id}')">
        <option value="">-- ${categoryInfo.name}-Disziplin wählen --</option>
    `;

    disciplines.forEach(disc => {
      const selected = disc.key === selectedValue ? 'selected' : '';
      html += `<option value="${disc.key}" ${selected}>${disc.name}</option>`;
    });

    html += '</select>';
    return html;
  }

  /**
   * Rendert ein Eingabefeld basierend auf der Disziplin
   * @param {string} category - Kategorie
   * @param {string} discipline - Disziplin-Key
   * @param {string} idPrefix - Prefix für IDs
   * @returns {string} HTML
   */
  renderPerformanceInput(category, discipline, idPrefix = '') {
    if (!discipline) return '';

    const disciplineData = this.calculator.data.leistungstabellen[category][discipline];
    if (!disciplineData) return '';

    const einheit = disciplineData.einheit;

    // Spezialbehandlung für Halbmarathon und Marathon (feste Distanzen)
    if (discipline === 'halbmarathon') {
      return `
        <div class="form-group check">
          <label>
            <input type="checkbox" id="${idPrefix}Completed" checked onchange="document.getElementById('${idPrefix}Value').value = this.checked ? '21.1' : ''">
            Halbmarathon erfolgreich absolviert (21,1 km)
          </label>
          <input type="hidden" id="${idPrefix}Value" value="21.1">
        </div>
      `;
    } else if (discipline === 'marathon') {
      return `
        <div class="form-group check">
          <label>
            <input type="checkbox" id="${idPrefix}Completed" checked onchange="document.getElementById('${idPrefix}Value').value = this.checked ? '42.2' : ''">
            Marathon erfolgreich absolviert (42,2 km)
          </label>
          <input type="hidden" id="${idPrefix}Value" value="42.2">
        </div>
      `;
    }

    if (einheit === 'klasse') {
      return `
        <select id="${idPrefix}Value" class="performance-input" aria-label="Distanz">
          <option value="">-- Distanz wählen --</option>
          <option value="1">Kurzdistanz</option>
          <option value="2">Mitteldistanz</option>
          <option value="3">Langdistanz</option>
        </select>
      `;
    }

    if (einheit === 'zeit') {
      return `
        <div class="time-input-group">
          <div class="input-addon" data-unit="min">
            <input type="number" id="${idPrefix}Minutes" class="performance-input"
                   min="0" placeholder="0" aria-label="Minuten" />
          </div>
          <div class="input-addon" data-unit="sek">
            <input type="number" id="${idPrefix}Seconds" class="performance-input"
                   min="0" max="59" placeholder="00" aria-label="Sekunden" />
          </div>
        </div>
      `;
    } else if (einheit === 'wiederholungen') {
      return `
        <div class="input-addon" data-unit="Wdh.">
          <input type="number" id="${idPrefix}Value" class="performance-input"
                 min="0" placeholder="Anzahl" />
        </div>
      `;
    } else if (einheit === 'sekunden') {
      return `
        <div class="input-addon" data-unit="sek">
          <input type="number" id="${idPrefix}Value" class="performance-input"
                 min="0" placeholder="Sekunden" />
        </div>
      `;
    } else if (einheit === 'meter') {
      return `
        <div class="input-addon" data-unit="m">
          <input type="number" id="${idPrefix}Value" class="performance-input"
                 min="0" placeholder="Meter" />
        </div>
      `;
    } else if (einheit === 'distanz') {
      return `
        <div class="input-addon" data-unit="km">
          <input type="number" id="${idPrefix}Value" class="performance-input"
                 min="0" step="0.1" placeholder="Kilometer" />
        </div>
      `;
    }

    return '';
  }

  /**
   * Rendert das Ergebnis einer Einzelperson
   * @param {Object} result - Berechnungsergebnis
   * @returns {string} HTML
   */
  renderIndividualResult(result) {
    if (result.error) {
      return `<div class="error-message">${result.error}</div>`;
    }

    const categories = ['ausdauer', 'kraft', 'koordination'];
    const badges = {};
    categories.forEach(c => { badges[c] = result.details[c]?.badge || null; });
    const limits = this.limitingCategories(badges);
    const names = { bronze: 'Bronze', silber: 'Silber', gold: 'Gold' };

    const segments = Object.entries(result.details).map(([category, detail]) => `
      <li class="segment" data-level="${detail.badge || 'none'}">
        <span class="segment-category">${this.icon(category)}${this.calculator.getCategoryInfo(category).name}</span>
        <span class="segment-discipline">${detail.disciplineName}</span>
        <span class="segment-value num">${this.calculator.formatValue(detail.value, detail.einheit)}</span>
        ${this.renderRating(detail.badge)}
        ${limits.includes(category) ? '<span class="segment-limit">Begrenzt das Abzeichen</span>' : ''}
      </li>
    `).join('');

    return `
      <h3 class="result-header">
        Altersklasse: ${result.ageGroup} (${result.age} Jahre)
      </h3>
      <div class="abzeichen" data-level="${result.finalBadge || 'none'}">
        <div class="abzeichen-head">
          <p class="abzeichen-title">${result.finalBadge ? `${names[result.finalBadge]}-Abzeichen` : 'Nicht bestanden'}</p>
          <p class="abzeichen-sub">${result.finalBadge ? 'Deutsches Feuerwehr-Fitnessabzeichen' : 'Mindestens eine Disziplin wurde nicht erfolgreich absolviert'}</p>
        </div>
        <ul class="segments">${segments}</ul>
      </div>
    `;
  }

  /**
   * Rendert die Gruppentabelle
   * @param {Array} groupResults - Array von Gruppenergebnissen
   * @returns {string} HTML
   */
  renderGroupTable(groupResults) {
    if (!groupResults || groupResults.length === 0) {
      return '<p class="empty-message">Noch keine Personen in der Gruppe</p>';
    }

    const categories = ['ausdauer', 'kraft', 'koordination'];
    const rows = groupResults.map(person => {
      const cells = categories.map(category => {
        const d = person.details?.[category] || {};
        const label = this.calculator.getCategoryInfo(category).name;
        if (!d.disciplineName) return `<td data-label="${label}" class="empty">—</td>`;
        return `
          <td data-label="${label}">
            <span class="cell-meta">${d.disciplineName}</span>
            <span class="cell-value num">${d.value ? this.calculator.formatValue(d.value, d.einheit) : '—'}</span>
            ${this.renderRating(d.badge)}
          </td>`;
      }).join('');

      return `
        <tr data-person-id="${person.id}">
          <th scope="row" class="name-cell">
            ${this.escapeHtml(person.name)}
            <span class="cell-meta num">${person.error || `${person.age} Jahre, AK ${person.ageGroup}`}</span>
          </th>
          ${cells}
          <td data-label="Abzeichen" class="final-cell">${this.renderRating(person.finalBadge)}</td>
          <td class="actions-cell">
            <button type="button" class="action-btn edit-btn" onclick="editGroupPerson('${person.id}')" title="Bearbeiten" aria-label="Bearbeiten">${this.icon('edit')}</button>
            <button type="button" class="action-btn delete-btn" onclick="deleteGroupPerson('${person.id}')" title="Löschen" aria-label="Löschen">${this.icon('trash')}</button>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <table class="group-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Ausdauer</th>
            <th scope="col">Kraft</th>
            <th scope="col">Koordination</th>
            <th scope="col">Abzeichen</th>
            <th scope="col"><span class="visually-hidden">Aktionen</span></th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  /**
   * Rendert das Formular zum Hinzufügen einer Person zur Gruppe
   * @param {Object} person - Optional: Personendaten zum Bearbeiten
   * @returns {string} HTML
   */
  renderGroupPersonForm(person = null) {
    const isEdit = person !== null;
    const formTitle = isEdit ? 'Person bearbeiten' : 'Person hinzufügen';
    const buttonText = isEdit ? 'Aktualisieren' : 'Hinzufügen';

    return `
      <div class="group-person-form">
        <h3>${formTitle}</h3>

        <div class="form-row">
          <div class="form-group">
            <label for="groupPersonName">Name</label>
            <input type="text" id="groupPersonName" value="${this.escapeHtml(person?.name || '')}"
                   placeholder="Max Mustermann" />
          </div>
          <div class="form-group">
            <label for="groupPersonBirthYear">Geburtsjahr</label>
            <input type="number" id="groupPersonBirthYear" value="${person?.birthYear || ''}"
                   min="1950" max="${new Date().getFullYear()}" placeholder="1990" />
          </div>
        </div>

        <div class="disc-row">
        <div class="form-group">
          <label for="groupAusdauer">Ausdauer-Disziplin</label>
          ${this.renderDisciplineSelect('ausdauer', person?.performances?.ausdauer?.discipline || '', 'groupAusdauer')}
        </div>
        <div id="groupAusdauerInput" class="performance-input-container"></div>
        </div>

        <div class="disc-row">
        <div class="form-group">
          <label for="groupKraft">Kraft-Disziplin</label>
          ${this.renderDisciplineSelect('kraft', person?.performances?.kraft?.discipline || '', 'groupKraft')}
        </div>
        <div id="groupKraftInput" class="performance-input-container"></div>
        </div>

        <div class="disc-row">
        <div class="form-group">
          <label for="groupKoordination">Koordinations-Disziplin</label>
          ${this.renderDisciplineSelect('koordination', person?.performances?.koordination?.discipline || '', 'groupKoordination')}
        </div>
        <div id="groupKoordinationInput" class="performance-input-container"></div>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" onclick="saveGroupPerson('${person?.id || ''}')">${buttonText}</button>
          ${isEdit ? '<button class="btn btn-secondary" onclick="cancelEditGroupPerson()">Abbrechen</button>' : ''}
        </div>
      </div>
    `;
  }

  /**
   * Helper: Escaped HTML
   * @param {string} text - Text
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(text).replace(/[&<>"']/g, c => entities[c]);
  }

  /**
   * Formatiert Plaintext-Beschreibung zu strukturiertem HTML.
   * Absätze werden an \n\n getrennt; Zeilen mit "Bronze:"/"Silber:"/"Gold:"
   * werden als farbige Badge-Liste gerendert.
   * @param {string} text
   * @returns {string} HTML
   */
  formatModalContent(text) {
    if (!text) return '';
    return text.split('\n\n').map(para => {
      const lines = para.split('\n');
      const hasBadgeLines = lines.some(l => /^(Bronze|Silber|Gold):/i.test(l));

      if (hasBadgeLines) {
        const items = lines.map(line => {
          const m = line.match(/^(Bronze|Silber|Gold):\s*(.+)/i);
          if (m) {
            const key = m[1].toLowerCase();
            const cssClass = key === 'silber' ? 'silber' : key;
            return `<li class="info-badge-item">
              <span class="badge-mini badge-${cssClass}">${this.escapeHtml(m[1])}</span>
              <span>${this.escapeHtml(m[2])}</span>
            </li>`;
          }
          return `<li class="info-badge-item info-badge-plain">${this.escapeHtml(line)}</li>`;
        }).join('');
        return `<ul class="info-badge-list">${items}</ul>`;
      }

      const htmlLines = lines.map(l => this.escapeHtml(l)).join('<br>');
      return `<p class="info-para">${htmlLines}</p>`;
    }).join('');
  }

  /**
   * Helper: Kapitalisiert ersten Buchstaben
   * @param {string} str - String
   * @returns {string} Kapitalisierter String
   */
  capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}

// Export für Module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = dFFAUI;
}

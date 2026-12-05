// BREAD GURU — Core Application Engine (v10.0)
// Dual Mode: Artisanal Baguettes & Sourdough Boules / Bâtards
// Persistent Session State, Wall-Clock-Proof Timers, Wake Lock, System Notifications,
// Native .ics Calendar Alarms, Unified Formula Math, & Guided Baking Mode

(function() {
    'use strict';

    const STATE_STORAGE_KEY = 'bread_guru_state_v1';

    // Application State
    let isRestoringState = false;
    let activeTab = 'diagnose'; // 'diagnose' | 'recipes' | 'methods'
    let activeKbTopic = '10_SOURDOUGH_BOULE_AND_BATARD_MASTERY.md';
    let currentFormatMode = 'baguette'; // 'baguette' | 'boule'
    let currentBase64Images = [];
    let selectedModel = 'gemini-2.5-flash';
    let currentRecipeId = 'modernist_a_plus';
    let currentSourceFilter = 'all';
    let currentLeavenFilter = 'all'; // 'all' | 'sourdough' | 'yeast' | 'hybrid'
    let currentFlourBasis = 500;
    let currentLoavesCount = 3;
    let currentHydration = 70.5;
    let activeFlour = null;

    // Hardware & Audio Handles
    let sharedAudioCtx = null;
    let wakeLockSentinel = null;

    // Immersive Baking Mode State
    const bakingState = {
        active: false,
        overlayOpen: false,
        recipe: null,
        flourId: 't65_bio',
        flourName: 'French Tradition T65 Bio',
        flourBasis: 500,
        loavesCount: 3,
        hydration: 70.5,
        stepIndex: 0,
        completedSteps: [],
        timerTotalSeconds: 1200,
        timerRemainingSeconds: 1200,
        timerRunning: false,
        timerInterval: null,
        timerEndTime: null,
        timerExpiredAt: null,
        alarmAcknowledged: false,
        soundEnabled: true,
        wakeLockPreferred: true,
        alarmInterval: null
    };

    // DOM References
    const DOM = {
        // Format Switcher
        btnFormatBaguette: document.getElementById('btn-format-baguette'),
        btnFormatBoule: document.getElementById('btn-format-boule'),
        telemetryFormat: document.getElementById('telemetry-format'),
        recipeFormatTitle: document.getElementById('recipe-format-title'),
        recipeFormatSubtitle: document.getElementById('recipe-format-subtitle'),

        // Nav Tabs
        navDiagnose: document.getElementById('nav-diagnose'),
        navRecipes: document.getElementById('nav-recipes'),
        navMethods: document.getElementById('nav-methods'),
        navPills: document.querySelectorAll('.nav-tab'),
        tabViews: document.querySelectorAll('.tab-view'),

        // Persistent Active Bake Banner
        activeBakeBanner: document.getElementById('active-bake-banner'),
        abRecipeTitle: document.getElementById('ab-recipe-title'),
        abStepLabel: document.getElementById('ab-step-label'),
        abTimerReadout: document.getElementById('ab-timer-readout'),
        btnResumeBake: document.getElementById('btn-resume-bake'),
        btnEndBakeBanner: document.getElementById('btn-end-bake-banner'),

        // Settings
        settingsBtn: document.getElementById('settings-btn'),
        settingsModal: document.getElementById('settings-modal'),
        btnCloseSettings: document.getElementById('btn-close-settings'),
        btnSaveSettings: document.getElementById('btn-save-settings'),
        geminiKey: document.getElementById('gemini-key'),
        modelPreference: document.getElementById('model-preference'),
        settingsStatus: document.getElementById('settings-status'),
        btnTestKey: document.getElementById('btn-test-key'),

        // Telemetry
        headerFlourSelector: document.getElementById('header-flour-selector'),
        telemetryProtein: document.getElementById('telemetry-protein'),
        telemetryHydr: document.getElementById('telemetry-hydr'),

        // Camera & Diagnosis
        cameraPlaceholder: document.getElementById('camera-placeholder'),
        cameraInput: document.getElementById('camera-input'),
        galleryInput: document.getElementById('gallery-input'),
        previewContainer: document.getElementById('preview-container'),
        imageBadge: document.getElementById('image-count-badge'),
        contextInput: document.getElementById('context-input'),
        btnAnalyze: document.getElementById('btn-analyze'),
        diagnosticPanel: document.getElementById('diagnostic-panel'),
        diagnosticContent: document.getElementById('diagnostic-content'),
        btnClearResult: document.getElementById('btn-clear-result'),
        loaderOverlay: document.getElementById('loader-overlay'),
        loaderText: document.getElementById('loader-text'),
        btnFlash: document.getElementById('btn-flash'),
        btnPro: document.getElementById('btn-pro'),
        activeModelDisplay: document.getElementById('active-model-display'),

        // Unified Recipe Section
        recipeBookFilters: document.getElementById('recipe-book-filters'),
        recipeLeavenFilters: document.getElementById('recipe-leaven-filters'),
        recipeSelectorPills: document.getElementById('recipe-selector-pills'),
        recipeBookBadge: document.getElementById('recipe-book-badge'),
        displayRecipeTitle: document.getElementById('display-recipe-title'),
        displayRecipeDesc: document.getElementById('display-recipe-desc'),
        recipeAuthorNotes: document.getElementById('recipe-author-notes'),
        btnStartBakingMode: document.getElementById('btn-start-baking-mode'),

        // Flour Profiler
        recipeFlourSelector: document.getElementById('recipe-flour-selector'),
        inputProtein: document.getElementById('input-protein'),
        selectBio: document.getElementById('select-bio'),
        flourNotesBanner: document.getElementById('flour-notes-banner'),

        // Hydration & Bassinage Slider
        sliderHydration: document.getElementById('slider-hydration'),
        valHydrationDisplay: document.getElementById('val-hydration-display'),
        displayTotalWater: document.getElementById('display-total-water'),
        hydrZoneBadge: document.getElementById('hydr-zone-badge'),

        // Batch Scaler
        labelUnitCount: document.getElementById('label-unit-count'),
        btnDecLoaves: document.getElementById('btn-dec-loaves'),
        btnIncLoaves: document.getElementById('btn-inc-loaves'),
        displayLoaves: document.getElementById('display-loaves'),
        displayPortionEstimate: document.getElementById('display-portion-estimate'),
        inputFlourBasis: document.getElementById('input-flour-basis'),

        // Recipe Table & Steps
        recipeTableBody: document.getElementById('recipe-table-body'),
        recipeStepsList: document.getElementById('recipe-steps-list'),

        // Knowledge Base
        kbChips: document.querySelectorAll('.kb-chip[data-kb]'),
        kbMarkdownContent: document.getElementById('kb-markdown-content'),

        // Immersive Baking Mode Overlay
        bakingModeOverlay: document.getElementById('baking-mode-overlay'),
        bmRecipeName: document.getElementById('bm-recipe-name'),
        bmRecipeSpecs: document.getElementById('bm-recipe-specs'),
        bmWakelockToggle: document.getElementById('bm-wakelock-toggle'),
        bmNotifyToggle: document.getElementById('bm-notify-toggle'),
        bmSoundToggle: document.getElementById('bm-sound-toggle'),
        bmMinimizeBtn: document.getElementById('bm-minimize-btn'),
        bmCloseBtn: document.getElementById('bm-close-btn'),
        bmStepBadge: document.getElementById('bm-step-badge'),
        bmStepCounter: document.getElementById('bm-step-counter'),
        bmStepTitle: document.getElementById('bm-step-title'),
        bmStepInstructions: document.getElementById('bm-step-instructions'),
        bmStepCues: document.getElementById('bm-step-cues'),
        bmTimerDisplay: document.getElementById('bm-timer-display'),
        bmTimerEta: document.getElementById('bm-timer-eta'),
        bmTimerStatus: document.getElementById('bm-timer-status'),
        bmBtnToggleTimer: document.getElementById('bm-btn-toggle-timer'),
        bmBtnResetTimer: document.getElementById('bm-btn-reset-timer'),
        bmBtnAdd5: document.getElementById('bm-btn-add5'),
        bmBtnSub5: document.getElementById('bm-btn-sub5'),
        bmBtnCalendarAlarm: document.getElementById('bm-btn-calendar-alarm'),
        bmBtnPrev: document.getElementById('bm-btn-prev'),
        bmBtnComplete: document.getElementById('bm-btn-complete'),
        bmProgressFill: document.getElementById('bm-progress-fill'),
        bmStepPills: document.getElementById('bm-step-pills'),
        bmAlarmModal: document.getElementById('bm-alarm-modal'),
        bmAlarmTitle: document.getElementById('bm-alarm-title'),
        bmAlarmDesc: document.getElementById('bm-alarm-desc'),
        bmBtnAlarmNext: document.getElementById('bm-btn-alarm-next'),
        bmBtnDismissAlarm: document.getElementById('bm-btn-dismiss-alarm')
    };

    // =========================================================================
    // PERSISTENT STATE STORAGE (SURVIVES RELOADS & OS TAB DISCARDS)
    // =========================================================================
    function saveAppState() {
        if (isRestoringState) return;
        try {
            const payload = {
                version: 10,
                savedAt: Date.now(),
                activeTab: activeTab,
                kbTopic: activeKbTopic,
                formatMode: currentFormatMode,
                sourceFilter: currentSourceFilter,
                leavenFilter: currentLeavenFilter,
                recipeId: currentRecipeId,
                flourId: activeFlour ? activeFlour.id : 't65_bio',
                flourOverrides: activeFlour ? {
                    protein: activeFlour.protein,
                    is_bio: activeFlour.is_bio
                } : null,
                flourBasis: currentFlourBasis,
                loavesCount: currentLoavesCount,
                hydration: currentHydration,
                baking: {
                    active: bakingState.active,
                    overlayOpen: bakingState.overlayOpen,
                    recipeId: bakingState.recipe ? bakingState.recipe.id : null,
                    flourId: bakingState.flourId,
                    flourName: bakingState.flourName,
                    flourBasis: bakingState.flourBasis,
                    loavesCount: bakingState.loavesCount,
                    hydration: bakingState.hydration,
                    stepIndex: bakingState.stepIndex,
                    completedSteps: Array.isArray(bakingState.completedSteps) ? bakingState.completedSteps : [],
                    timerTotalSeconds: bakingState.timerTotalSeconds,
                    timerRemainingSeconds: bakingState.timerRemainingSeconds,
                    timerRunning: bakingState.timerRunning,
                    timerEndTime: bakingState.timerEndTime,
                    timerExpiredAt: bakingState.timerExpiredAt,
                    alarmAcknowledged: bakingState.alarmAcknowledged,
                    soundEnabled: bakingState.soundEnabled,
                    wakeLockPreferred: bakingState.wakeLockPreferred
                }
            };
            localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
        } catch (err) {
            console.warn('Unable to save Bread Guru state:', err);
        }
    }

    function loadAppState() {
        try {
            const raw = localStorage.getItem(STATE_STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return null;
            return parsed;
        } catch (err) {
            console.warn('Unable to load Bread Guru state:', err);
            return null;
        }
    }

    // =========================================================================
    // UNIFIED RECIPE CATALOG (MASTER + OG LITERATURE)
    // =========================================================================
    function getAllRecipes() {
        const list = [];

        if (typeof RECIPES_BAGUETTE !== 'undefined') {
            RECIPES_BAGUETTE.forEach(r => {
                list.push(Object.assign({
                    is_master: true,
                    book_id: 'master',
                    book: 'Master Method',
                    citation: 'Calibrated Synthesis',
                    format: 'baguette',
                    author_notes: r.subtitle || 'Synthesized master method for artisanal baguette baking.',
                    base_yield: r.base_yield || 3,
                    flour_basis: r.flour_basis || 500,
                    unit_name: 'Baguette'
                }, r));
            });
        }

        if (typeof RECIPES_BOULE !== 'undefined') {
            RECIPES_BOULE.forEach(r => {
                list.push(Object.assign({
                    is_master: true,
                    book_id: 'master',
                    book: 'Master Method',
                    citation: 'Calibrated Synthesis',
                    format: 'boule',
                    author_notes: r.subtitle || 'Synthesized master method for hearth boule & bâtard baking.',
                    base_yield: r.base_yield || 2,
                    flour_basis: r.flour_basis || 500,
                    unit_name: 'Boule'
                }, r));
            });
        }

        if (typeof OG_RECIPES !== 'undefined') {
            OG_RECIPES.forEach(r => {
                list.push(Object.assign({
                    is_master: false,
                    subtitle: `${r.author} • ${r.citation}`,
                    flour_basis: 500,
                    base_yield: (r.format === 'baguette') ? 3 : 2,
                    unit_name: (r.format === 'baguette') ? 'Baguette' : 'Boule'
                }, r));
            });
        }

        return list;
    }

    const LEAVEN_FILTERS = [
        { id: 'all', label: 'Any leavening' },
        { id: 'sourdough', label: '🫙 Sourdough only' },
        { id: 'yeast', label: '🧪 Commercial yeast only' },
        { id: 'hybrid', label: '🔀 Hybrid (both)' }
    ];
    const LEAVEN_BADGE = { sourdough: '🫙 Sourdough', yeast: '🧪 Yeast', hybrid: '🔀 Hybrid' };

    const SOURCE_FILTERS = [
        { id: 'all', label: 'All Sources' },
        { id: 'master', label: '🌟 Master Methods' },
        { id: 'modernist', label: 'Modernist Bread' },
        { id: 'tartine', label: 'Tartine Bread' },
        { id: 'lanio', label: 'All About Baguette' },
        { id: 'perfect_loaf', label: 'The Perfect Loaf' },
        { id: 'forkish', label: 'Flour Water Salt Yeast' },
        { id: 'poilane', label: 'Poilâne' },
        { id: 'king_arthur', label: 'King Arthur' },
        { id: 'greenway', label: 'Discovering Sourdough' }
    ];

    function renderLeavenFilters() {
        if (!DOM.recipeLeavenFilters) return;
        DOM.recipeLeavenFilters.innerHTML = '';
        LEAVEN_FILTERS.forEach(lf => {
            const btn = document.createElement('button');
            btn.className = `kb-chip ${lf.id === currentLeavenFilter ? 'active' : ''}`;
            btn.textContent = lf.label;
            btn.addEventListener('click', () => {
                DOM.recipeLeavenFilters.querySelectorAll('.kb-chip').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                currentLeavenFilter = lf.id;
                renderRecipePills();
                saveAppState();
            });
            DOM.recipeLeavenFilters.appendChild(btn);
        });
    }

    // =========================================================================
    // INITIALIZATION & STATE RESTORATION
    // =========================================================================
    function registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js').catch(() => {});
            });
        }
    }

    function switchTab(tab) {
        if (!tab) return;
        activeTab = tab;
        DOM.navPills.forEach(p => {
            p.classList.toggle('active', p.dataset.tab === tab);
        });
        DOM.tabViews.forEach(v => {
            v.classList.toggle('active', v.id === `view-${tab}`);
        });
    }

    function init() {
        registerServiceWorker();

        isRestoringState = true;
        const saved = loadAppState();

        initFlourProfiles(saved?.flourId, saved?.flourOverrides);

        // Load saved API key & model
        const savedKey = localStorage.getItem('baguette_gemini_key') || localStorage.getItem('ml_gemini_key') || '';
        if (DOM.geminiKey) DOM.geminiKey.value = savedKey;
        const savedModel = localStorage.getItem('baguette_gemini_model') || 'gemini-2.5-flash';
        selectedModel = savedModel;
        if (DOM.modelPreference) DOM.modelPreference.value = savedModel;
        updateModelUI(savedModel);

        // Restore saved navigation & filters
        if (saved) {
            if (saved.activeTab) activeTab = saved.activeTab;
            if (saved.kbTopic) activeKbTopic = saved.kbTopic;
            if (saved.formatMode) currentFormatMode = saved.formatMode;
            if (saved.sourceFilter) currentSourceFilter = saved.sourceFilter;
            if (saved.leavenFilter) currentLeavenFilter = saved.leavenFilter;
            if (saved.recipeId) currentRecipeId = saved.recipeId;
            if (typeof saved.flourBasis === 'number' && saved.flourBasis >= 100) currentFlourBasis = saved.flourBasis;
            if (typeof saved.loavesCount === 'number' && saved.loavesCount >= 1) currentLoavesCount = saved.loavesCount;
            if (typeof saved.hydration === 'number' && saved.hydration >= 50) currentHydration = saved.hydration;
        } else {
            const legacyFormat = localStorage.getItem('baguette_format_mode');
            if (legacyFormat === 'baguette' || legacyFormat === 'boule') currentFormatMode = legacyFormat;
        }

        // Apply Tab & Knowledge Base UI
        switchTab(activeTab);
        DOM.kbChips.forEach(c => c.classList.toggle('active', c.dataset.kb === activeKbTopic));
        renderKBContent(activeKbTopic);

        // Apply Format & Recipe UI without clobbering saved hydration/scale
        setFormatMode(currentFormatMode, { preserveState: Boolean(saved) });
        renderSourceFilters();
        renderLeavenFilters();
        renderRecipePills({ preserveState: Boolean(saved) });

        if (saved) {
            if (DOM.displayLoaves) DOM.displayLoaves.textContent = currentLoavesCount;
            if (DOM.inputFlourBasis) DOM.inputFlourBasis.value = currentFlourBasis;
            if (DOM.sliderHydration) DOM.sliderHydration.value = currentHydration;
            updateHydrationUI();
            renderRecipesTable();
        }

        // Restore Sound / Wake Lock Preferences & Active Bake Session
        if (saved?.baking) {
            bakingState.soundEnabled = (saved.baking.soundEnabled !== undefined) ? Boolean(saved.baking.soundEnabled) : true;
            bakingState.wakeLockPreferred = (saved.baking.wakeLockPreferred !== undefined) ? Boolean(saved.baking.wakeLockPreferred) : true;
        }
        updateSoundToggleUI();
        updateWakeLockToggleUI();
        updateNotificationToggleUI();

        if (saved?.baking?.active) {
            const all = getAllRecipes();
            const bakeRecipe = all.find(r => r.id === saved.baking.recipeId);
            if (bakeRecipe) {
                bakingState.active = true;
                bakingState.overlayOpen = Boolean(saved.baking.overlayOpen);
                bakingState.recipe = bakeRecipe;
                bakingState.flourId = saved.baking.flourId || (activeFlour ? activeFlour.id : 't65_bio');
                bakingState.flourName = saved.baking.flourName || (activeFlour ? activeFlour.name : 'T65');
                bakingState.flourBasis = saved.baking.flourBasis || currentFlourBasis;
                bakingState.loavesCount = saved.baking.loavesCount || currentLoavesCount;
                bakingState.hydration = saved.baking.hydration || currentHydration;
                bakingState.stepIndex = Math.min(
                    Math.max(0, saved.baking.stepIndex || 0),
                    Math.max(0, bakeRecipe.steps.length - 1)
                );
                bakingState.completedSteps = Array.isArray(saved.baking.completedSteps) ? saved.baking.completedSteps : [];
                bakingState.timerTotalSeconds = saved.baking.timerTotalSeconds || (bakeRecipe.steps[bakingState.stepIndex]?.timer_seconds || 1800);
                bakingState.timerRemainingSeconds = (typeof saved.baking.timerRemainingSeconds === 'number')
                    ? saved.baking.timerRemainingSeconds
                    : bakingState.timerTotalSeconds;
                bakingState.timerRunning = Boolean(saved.baking.timerRunning);
                bakingState.timerEndTime = saved.baking.timerEndTime || null;
                bakingState.timerExpiredAt = saved.baking.timerExpiredAt || null;
                bakingState.alarmAcknowledged = Boolean(saved.baking.alarmAcknowledged);

                reconcileTimerFromClock(true);

                // Reopen overlay automatically if it was open OR timer expired while closed
                if (bakingState.overlayOpen || (bakingState.timerExpiredAt && !bakingState.alarmAcknowledged)) {
                    openBakingOverlay(true);
                } else {
                    updateActiveBakeBanner();
                }

                if (bakingState.timerRunning || (bakingState.timerExpiredAt && !bakingState.alarmAcknowledged)) {
                    startTimerTicker();
                }
            }
        }

        isRestoringState = false;
        bindEvents();
        saveAppState();
    }

    // Set Format Mode (Baguette vs Boule)
    function setFormatMode(mode, options = {}) {
        const preserveState = Boolean(options.preserveState);
        currentFormatMode = mode;
        localStorage.setItem('baguette_format_mode', mode);

        DOM.btnFormatBaguette.classList.toggle('active', mode === 'baguette');
        DOM.btnFormatBoule.classList.toggle('active', mode === 'boule');

        if (mode === 'baguette') {
            DOM.telemetryFormat.textContent = 'Baguette (Couche)';
            DOM.recipeFormatTitle.textContent = 'Artisanal Baguettes';
            DOM.recipeFormatSubtitle.textContent = 'Curated master formulas & authentic literature recipes scaled to exact grams with interactive hydration';
            DOM.labelUnitCount.textContent = 'BAGUETTE COUNT:';
            if (!preserveState) {
                currentLoavesCount = 3;
                currentFlourBasis = 500;
            }
        } else {
            DOM.telemetryFormat.textContent = 'Boule (Dutch Oven)';
            DOM.recipeFormatTitle.textContent = 'Sourdough Boules & Bâtards';
            DOM.recipeFormatSubtitle.textContent = 'Cast iron combo cooker & Dutch oven hearth loaves scaled to exact grams with bassinage staging';
            DOM.labelUnitCount.textContent = 'BOULE COUNT:';
            if (!preserveState) {
                currentLoavesCount = 2;
                currentFlourBasis = 500;
            }
        }

        DOM.displayLoaves.textContent = currentLoavesCount;
        DOM.inputFlourBasis.value = currentFlourBasis;

        if (!preserveState) {
            renderRecipePills({ preserveState: false });
            saveAppState();
        }
    }

    // =========================================================================
    // SOURCE FILTERS & RECIPE SELECTION
    // =========================================================================
    function renderSourceFilters() {
        if (!DOM.recipeBookFilters) return;
        DOM.recipeBookFilters.innerHTML = '';

        SOURCE_FILTERS.forEach(sf => {
            const btn = document.createElement('button');
            btn.className = `kb-chip ${sf.id === currentSourceFilter ? 'active' : ''}`;
            btn.textContent = sf.label;
            btn.addEventListener('click', () => {
                DOM.recipeBookFilters.querySelectorAll('.kb-chip').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                currentSourceFilter = sf.id;
                renderRecipePills();
                saveAppState();
            });
            DOM.recipeBookFilters.appendChild(btn);
        });
    }

    function renderRecipePills(options = {}) {
        const preserveState = Boolean(options.preserveState);
        if (!DOM.recipeSelectorPills) return;
        DOM.recipeSelectorPills.innerHTML = '';

        const allRecipes = getAllRecipes();
        const all = (currentLeavenFilter === 'all') ? allRecipes : allRecipes.filter(r => r.leavening === currentLeavenFilter);
        let filtered = all.filter(r => r.format === currentFormatMode);

        if (currentSourceFilter !== 'all') {
            const bySource = filtered.filter(r => r.book_id === currentSourceFilter);
            if (bySource.length > 0) {
                filtered = bySource;
            } else {
                const sourceAll = all.filter(r => r.book_id === currentSourceFilter);
                if (sourceAll.length > 0) {
                    filtered = sourceAll;
                }
            }
        }

        if (filtered.length === 0) {
            filtered = all.filter(r => r.format === currentFormatMode);
        }
        if (filtered.length === 0) {
            filtered = all;
        }
        if (filtered.length === 0) {
            DOM.recipeSelectorPills.innerHTML = '<span style="font-size: 13px; color: var(--text-muted); padding: 8px 0;">No recipe matches this source + leavening combination.</span>';
            return;
        }

        if (!filtered.some(r => r.id === currentRecipeId)) {
            currentRecipeId = filtered[0].id;
        }

        filtered.forEach(r => {
            const btn = document.createElement('button');
            const isActive = (r.id === currentRecipeId);
            btn.className = `recipe-pill-btn ${isActive ? 'active' : ''}`;
            btn.dataset.recipe = r.id;

            const icon = r.is_master ? '🌟' : ((r.format === 'baguette') ? '🥖' : '🍞');
            const sourceTag = r.is_master ? 'Master' : (r.book || '');
            const leavenTag = LEAVEN_BADGE[r.leavening] || '';
            btn.innerHTML = `${icon} <strong>${r.title}</strong> <small style="opacity: 0.8; font-size: 10px; margin-left: 4px;">(${sourceTag}${leavenTag ? ' · ' + leavenTag : ''})</small>`;

            btn.addEventListener('click', () => {
                DOM.recipeSelectorPills.querySelectorAll('.recipe-pill-btn').forEach(t => t.classList.remove('active'));
                btn.classList.add('active');
                selectRecipe(r.id);
                saveAppState();
            });
            DOM.recipeSelectorPills.appendChild(btn);
        });

        selectRecipe(currentRecipeId, { preserveState: preserveState });
    }

    function selectRecipe(recipeId, options = {}) {
        const preserveState = Boolean(options.preserveState);
        const all = getAllRecipes();
        const recipe = all.find(r => r.id === recipeId) || all[0];
        if (!recipe) return;

        currentRecipeId = recipe.id;

        if (recipe.format && recipe.format !== currentFormatMode) {
            currentFormatMode = recipe.format;
            DOM.btnFormatBaguette.classList.toggle('active', currentFormatMode === 'baguette');
            DOM.btnFormatBoule.classList.toggle('active', currentFormatMode === 'boule');
            DOM.telemetryFormat.textContent = (currentFormatMode === 'baguette') ? 'Baguette (Couche)' : 'Boule (Dutch Oven)';
            DOM.recipeFormatTitle.textContent = (currentFormatMode === 'baguette') ? 'Artisanal Baguettes' : 'Sourdough Boules & Bâtards';
            DOM.labelUnitCount.textContent = (currentFormatMode === 'baguette') ? 'BAGUETTE COUNT:' : 'BOULE COUNT:';
        }

        DOM.recipeBookBadge.textContent = recipe.is_master
            ? `Master Formula • ${recipe.format.toUpperCase()}`
            : `${recipe.book} • ${recipe.citation}`;
        DOM.displayRecipeTitle.textContent = recipe.title;
        DOM.displayRecipeDesc.textContent = `${recipe.author} • Base Hydration: ${recipe.base_hydration}%`;

        if (DOM.recipeAuthorNotes) {
            DOM.recipeAuthorNotes.innerHTML = recipe.author_notes || recipe.subtitle || 'Authentic unadulterated formulation directly from foundational literature.';
        }

        if (!preserveState && recipe.base_hydration) {
            currentHydration = recipe.base_hydration;
            DOM.sliderHydration.value = currentHydration;
            updateHydrationUI();
        }

        renderRecipesTable();
        if (!isRestoringState) saveAppState();
    }

    // =========================================================================
    // FLOUR PROFILES ENGINE
    // =========================================================================
    function initFlourProfiles(restoredFlourId, restoredOverrides) {
        if (typeof FLOUR_PROFILES === 'undefined') return;

        [DOM.headerFlourSelector, DOM.recipeFlourSelector].forEach(select => {
            select.innerHTML = '';
            FLOUR_PROFILES.forEach(fp => {
                const opt = document.createElement('option');
                opt.value = fp.id;
                opt.textContent = `${fp.name} (${fp.protein}%)`;
                select.appendChild(opt);
            });
        });

        const savedFlourId = restoredFlourId || localStorage.getItem('baguette_active_flour') || 't65_bio';
        setFlourProfile(savedFlourId, false);

        if (restoredOverrides && activeFlour) {
            if (typeof restoredOverrides.protein === 'number') {
                activeFlour.protein = restoredOverrides.protein;
                DOM.inputProtein.value = activeFlour.protein;
                DOM.telemetryProtein.textContent = `${activeFlour.protein.toFixed(1)}%`;
            }
            if (typeof restoredOverrides.is_bio === 'boolean') {
                activeFlour.is_bio = restoredOverrides.is_bio;
                DOM.selectBio.value = activeFlour.is_bio ? 'true' : 'false';
            }
        }
    }

    function setFlourProfile(flourId, syncSliders = true) {
        const fp = FLOUR_PROFILES.find(f => f.id === flourId) || FLOUR_PROFILES[0];
        activeFlour = Object.assign({}, fp);

        DOM.headerFlourSelector.value = activeFlour.id;
        DOM.recipeFlourSelector.value = activeFlour.id;
        DOM.inputProtein.value = activeFlour.protein;
        DOM.selectBio.value = activeFlour.is_bio ? 'true' : 'false';
        DOM.telemetryProtein.textContent = `${activeFlour.protein.toFixed(1)}%`;
        DOM.flourNotesBanner.innerHTML = `<strong>RHEOLOGY PROFILE:</strong> ${activeFlour.notes} | <em>Recommended Hydration: ${activeFlour.rec_hydration}% (Safe Limit: ${activeFlour.max_safe_hydration}%)</em>`;

        localStorage.setItem('baguette_active_flour', activeFlour.id);

        if (syncSliders) {
            currentHydration = (currentFormatMode === 'boule') ? Math.min(activeFlour.max_safe_hydration + 2, 76.0) : activeFlour.rec_hydration;
            DOM.sliderHydration.value = currentHydration;
        }

        updateHydrationUI();
        renderRecipesTable();
        if (!isRestoringState) saveAppState();
    }

    // =========================================================================
    // UNIFIED FORMULA TABLE & STEP QUANTITY COMPUTATION (SINGLE SOURCE OF TRUTH)
    // =========================================================================
    function formatGramValue(raw) {
        if (raw <= 0) return 0;
        if (raw < 10) {
            const rounded = Math.round(raw * 10) / 10;
            return (rounded % 1 === 0) ? Math.round(rounded) : rounded;
        }
        return Math.round(raw);
    }

    function computeFormulaData(recipe, flourBasis, targetHydr, loavesCount, flourProfile, formatMode) {
        const q = {};
        const formulaRows = [];
        let totalDoughWeight = 0;

        if (!recipe) {
            return { rows: formulaRows, totalDoughWeight: 0, quantities: q };
        }

        const effectiveFlourName = flourProfile ? flourProfile.name : 'Selected Flour';
        const effectiveAutolyse = flourProfile ? flourProfile.autolyse_min : 45;
        const bassinageThreshold = (flourProfile && flourProfile.bassinage_threshold)
            ? flourProfile.bassinage_threshold
            : ((recipe.format || formatMode) === 'boule' ? 66.0 : 64.0);
        const isMaster = Boolean(recipe.is_master || (recipe.ingredients && recipe.ingredients.some(i => i.type)));

        function assignIngredientTokens(nameLow, fmtGrams, ingType) {
            const gramStr = `${fmtGrams}g`;
            const slug = nameLow.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
            q[slug] = gramStr;
            if (ingType) q[ingType] = gramStr;

            if (nameLow.includes('salt') || nameLow.includes('sel')) q['salt'] = gramStr;
            if (nameLow.includes('yeast') || nameLow.includes('levure')) q['yeast'] = gramStr;
            if (nameLow.includes('levain') || nameLow.includes('leaven') || nameLow.includes('starter') || nameLow.includes('motherdough')) {
                q['levain'] = gramStr;
                q['levain_source_meta'] = nameLow;
            }
            if (nameLow.includes('poolish')) q['poolish'] = gramStr;
            if (nameLow.includes('fermentée') || nameLow.includes('fermentee') || nameLow.includes('old dough')) q['pate_fermentee'] = gramStr;
            if (nameLow.includes('corn')) q['corn_flour'] = gramStr;
            if (nameLow.includes('whole wheat')) q['flour_ww'] = gramStr;
            if (nameLow.includes('rye') || nameLow.includes('seigle')) q['flour_rye'] = gramStr;
            if (nameLow.includes('t80')) q['flour_t80'] = gramStr;
            if (nameLow.includes('ancient')) q['ancient_grains'] = gramStr;
            if (nameLow.includes('all-purpose') || /\bap\b/.test(nameLow)) q['flour_ap'] = gramStr;
            if (nameLow.includes('white') || nameLow.includes('bread flour') || nameLow.includes('high-gluten') || /\bap\b/.test(nameLow)) {
                if (!q['flour_white'] || nameLow.includes('bread flour') || nameLow.includes('white')) {
                    q['flour_white'] = gramStr;
                }
            }
            if (
                /flour|farine|unbleached|whole wheat|rye|seigle|t65|t80|ancient/i.test(nameLow) &&
                !nameLow.includes('levain') && !nameLow.includes('leaven') && !nameLow.includes('poolish') &&
                !nameLow.includes('bran') && !nameLow.includes('vital') && !nameLow.includes('corn')
            ) {
                if (!q['flour_main']) q['flour_main'] = gramStr;
            }
            if (nameLow.includes('olive')) q['olives'] = gramStr;
            if (nameLow.includes('walnut')) q['walnuts'] = gramStr;
            if (nameLow.includes('thyme')) q['thyme'] = gramStr;
            if (nameLow.includes('porridge') || (nameLow.includes('oat') && !nameLow.includes('bran'))) q['oat_porridge'] = gramStr;
            if (nameLow.includes('malt')) q['malt'] = gramStr;
            if (nameLow.includes('ascorbic')) q['ascorbic_acid'] = gramStr;
            if (nameLow.includes('seed')) q['seeds'] = gramStr;
            if (nameLow.includes('vital') && nameLow.includes('gluten')) q['vital_gluten'] = gramStr;
            if (nameLow.includes('polydextrose')) q['polydextrose'] = gramStr;
            if (nameLow.includes('bran')) q['wheat_bran'] = gramStr;
        }

        if (isMaster && recipe.ingredients) {
            const baseWaterPct = Math.min(targetHydr, bassinageThreshold);
            const bassinageWaterPct = Math.max(0, targetHydr - baseWaterPct);

            let prefermentWaterPct = 0;
            recipe.ingredients.forEach(ing => {
                if (ing.water_pct) prefermentWaterPct += ing.water_pct;
            });
            const netBaseWaterPct = Math.max(0, baseWaterPct - prefermentWaterPct);

            recipe.ingredients.forEach(ing => {
                let grams = 0;
                let effectivePct = ing.pct;
                let itemName = ing.name;
                let note = ing.note || '';

                if (ing.type === 'flour_main') {
                    grams = Math.round(flourBasis * (ing.pct / 100));
                    itemName = `${effectiveFlourName} (Main Dough)`;
                    note = `Autolysed with base water for ${effectiveAutolyse} min.`;
                    q['flour_main'] = `${grams}g`;
                    q['flour'] = `${grams}g`;
                } else if (ing.type === 'water_base') {
                    grams = Math.round(flourBasis * (netBaseWaterPct / 100));
                    effectivePct = netBaseWaterPct;
                    itemName = 'Base Water (Autolyse / Mix)';
                    note = 'At room / ambient temp. Deducts pre-ferment water.';
                    q['water_base'] = `${grams}g`;
                    q['water_main'] = `${grams}g`;
                } else if (ing.type === 'water_bassinage') {
                    grams = Math.round(flourBasis * (bassinageWaterPct / 100));
                    effectivePct = bassinageWaterPct;
                    itemName = 'Bassinage Water (Late Addition)';
                    note = bassinageWaterPct > 0
                        ? 'Add slowly in final 2 minutes of mix with salt.'
                        : 'Zero bassinage needed (target <= threshold).';
                    q['water_bassinage'] = `${grams}g`;
                    q['water_reserved'] = `${grams}g`;
                } else {
                    grams = formatGramValue(flourBasis * (ing.pct / 100));
                }

                totalDoughWeight += parseFloat(grams) || 0;
                assignIngredientTokens(ing.name.toLowerCase(), grams, ing.type);

                formulaRows.push({
                    item: itemName,
                    grams: grams,
                    pct: effectivePct.toFixed(1),
                    originalWeight: '—',
                    note: note
                });
            });

            const totalWaterG = Math.round(flourBasis * (targetHydr / 100));
            q['water_total'] = `${totalWaterG}g`;
            q['water_half'] = `${Math.round(totalWaterG / 2)}g`;
        } else if (recipe.ingredients) {
            // Authentic Literature Formulas (now responsive to Hydration Slider!)
            const baseHydr = recipe.base_hydration || targetHydr;
            const deltaPct = targetHydr - baseHydr;

            let bassIdx = -1;
            let mainWaterIdx = -1;
            recipe.ingredients.forEach((ing, idx) => {
                const nl = ing.name.toLowerCase();
                const isWaterRow = (nl.includes('water') || nl.includes('eau')) && !nl.includes('levain') && !nl.includes('poolish') && !nl.includes('porridge');
                if (!isWaterRow) return;
                if (nl.includes('bassinage') || nl.includes('reserved') || nl.includes('water 2')) {
                    bassIdx = idx;
                } else if (mainWaterIdx === -1) {
                    mainWaterIdx = idx;
                }
            });

            // Compute adjusted percentages for water rows
            const adjustedWaterPcts = {};
            if (bassIdx !== -1 && mainWaterIdx !== -1) {
                const origBass = recipe.ingredients[bassIdx].pct || 0;
                const origMain = recipe.ingredients[mainWaterIdx].pct || 0;
                if (deltaPct >= 0) {
                    adjustedWaterPcts[mainWaterIdx] = origMain;
                    adjustedWaterPcts[bassIdx] = origBass + deltaPct;
                } else {
                    const newBass = Math.max(0, origBass + deltaPct);
                    const leftoverDelta = (origBass + deltaPct) - newBass; // <= 0
                    adjustedWaterPcts[bassIdx] = newBass;
                    adjustedWaterPcts[mainWaterIdx] = Math.max(20, origMain + leftoverDelta);
                }
            } else if (mainWaterIdx !== -1) {
                const origMain = recipe.ingredients[mainWaterIdx].pct || 0;
                adjustedWaterPcts[mainWaterIdx] = Math.max(20, origMain + deltaPct);
            }

            let totalWaterGrams = 0;

            recipe.ingredients.forEach((ing, idx) => {
                const nl = ing.name.toLowerCase();
                const effectivePct = (adjustedWaterPcts[idx] !== undefined) ? adjustedWaterPcts[idx] : (ing.pct || 0);
                const grams = formatGramValue(flourBasis * (effectivePct / 100));
                totalDoughWeight += parseFloat(grams) || 0;

                let itemName = ing.name;
                const isPureFlourRow = /flour|farine|wheat|rye|seigle|t65|t80/i.test(nl) &&
                    !nl.includes('levain') && !nl.includes('leaven') && !nl.includes('poolish') &&
                    !nl.includes('bran') && !nl.includes('vital') && !nl.includes('corn');
                if (isPureFlourRow && flourProfile) {
                    itemName = `${itemName} [Active: ${effectiveFlourName}]`;
                }

                let note = ing.note || '';
                if (idx === mainWaterIdx && bassIdx === -1 && targetHydr > bassinageThreshold) {
                    const holdBackG = Math.round(flourBasis * ((targetHydr - bassinageThreshold) / 100));
                    if (holdBackG > 0) {
                        note = `${note ? note + ' ' : ''}(Tip: hold back ~${holdBackG}g for late bassinage above ${bassinageThreshold}%).`;
                    }
                } else if (idx === bassIdx && Math.abs(deltaPct) >= 0.4) {
                    note = `${note ? note + ' ' : ''}(Adjusted for ${targetHydr.toFixed(1)}% target hydration).`;
                }

                if (idx === bassIdx) {
                    q['water_bassinage'] = `${grams}g`;
                    q['water_reserved'] = `${grams}g`;
                } else if (idx === mainWaterIdx) {
                    q['water_base'] = `${grams}g`;
                    q['water_main'] = `${grams}g`;
                }
                if (idx === bassIdx || idx === mainWaterIdx || (nl.includes('water') && !nl.includes('levain') && !nl.includes('poolish') && !nl.includes('porridge'))) {
                    totalWaterGrams += parseFloat(grams) || 0;
                }

                assignIngredientTokens(nl, grams, ing.type);

                formulaRows.push({
                    item: itemName,
                    grams: grams,
                    pct: effectivePct > 0 ? effectivePct.toFixed(1) : '0.0',
                    originalWeight: ing.weight || '—',
                    note: note
                });
            });

            q['water_total'] = `${Math.round(totalWaterGrams)}g`;
            q['water_half'] = `${Math.round(totalWaterGrams / 2)}g`;
            if (q['water_reserved'] && q['salt']) {
                const resG = parseFloat(q['water_reserved']) || 0;
                const saltG = parseFloat(q['salt']) || 0;
                q['salt_solution'] = `${formatGramValue(resG + saltG)}g`;
            }
        }

        // Dynamic preferment & inclusion breakdown tokens (always sum identically to parent weight)
        if (q['levain']) {
            const levTotal = Math.round(parseFloat(q['levain']) || 0);
            const meta = q['levain_source_meta'] || '';
            let flourShare = 0.40; // Default 100% hydration levain (1:2:2 -> 20% seed, 40% flour, 40% water)
            if (meta.includes('60%') || meta.includes('stiff')) {
                flourShare = 0.50; // Stiff 60% hydr -> 20% seed, 50% flour, 30% water (1:2.5:1.5)
            } else if (meta.includes('75%')) {
                flourShare = 0.46; // 75% hydr -> 20% seed, 46% flour, 34% water
            } else if (meta.includes('80%')) {
                flourShare = 0.44; // 80% hydr -> 20% seed, 44% flour, 36% water
            }
            const seedG = Math.max(1, Math.round(levTotal * 0.20));
            const flourG = Math.max(1, Math.round(levTotal * flourShare));
            const waterG = Math.max(1, levTotal - seedG - flourG);
            q['levain_seed'] = `${seedG}g`;
            q['levain_flour'] = `${flourG}g`;
            q['levain_water'] = `${waterG}g`;
        }

        if (q['poolish']) {
            const pTotal = Math.round(parseFloat(q['poolish']) || 0);
            const pFlour = Math.round(pTotal / 2);
            const pWater = pTotal - pFlour;
            const pYeast = Math.max(0.1, Math.round(pTotal * 0.001 * 10) / 10);
            q['poolish_flour'] = `${pFlour}g`;
            q['poolish_water'] = `${pWater}g`;
            q['poolish_yeast'] = `${pYeast}g`;
        }

        if (q['pate_fermentee']) {
            const pfTotal = Math.round(parseFloat(q['pate_fermentee']) || 0);
            const pfFlour = Math.round(pfTotal * 0.60);
            const pfWater = Math.max(1, pfTotal - pfFlour - Math.max(1, Math.round(pfTotal * 0.015)));
            const pfSalt = Math.max(0.5, Math.round(pfTotal * 0.012 * 10) / 10);
            const pfYeast = Math.max(0.2, Math.round(pfTotal * 0.003 * 10) / 10);
            q['pf_flour'] = `${pfFlour}g`;
            q['pf_water'] = `${pfWater}g`;
            q['pf_salt'] = `${pfSalt}g`;
            q['pf_yeast'] = `${pfYeast}g`;
        }

        if (q['oat_porridge']) {
            const opTotal = Math.round(parseFloat(q['oat_porridge']) || 0);
            const oatsDry = Math.max(1, Math.round(opTotal / 3));
            const oatsWater = Math.max(1, opTotal - oatsDry);
            q['oats_dry'] = `${oatsDry}g`;
            q['oats_water'] = `${oatsWater}g`;
        }

        if (q['seeds']) {
            const sTotal = Math.round(parseFloat(q['seeds']) || 0);
            const sDry = Math.max(1, Math.round(sTotal / 2));
            const sWater = Math.max(1, sTotal - sDry);
            q['seeds_dry'] = `${sDry}g`;
            q['seeds_water'] = `${sWater}g`;
        }

        const safeLoaves = Math.max(1, loavesCount || 1);
        const pieceGrams = Math.round(totalDoughWeight / safeLoaves);
        q['loaf_count'] = String(safeLoaves);
        q['piece_weight'] = `~${pieceGrams}g`;
        q['total_dough'] = `~${Math.round(totalDoughWeight)}g`;

        return {
            rows: formulaRows,
            totalDoughWeight: totalDoughWeight,
            pieceGrams: pieceGrams,
            quantities: q
        };
    }

    function calculateRecipeQuantities(recipe, flourBasis, targetHydr, loavesCount, flourProfileOverride) {
        const fp = flourProfileOverride || activeFlour;
        return computeFormulaData(recipe, flourBasis, targetHydr, loavesCount, fp, currentFormatMode).quantities;
    }

    function resolveStepText(text, quantities, wrapHtml = false) {
        if (!text) return '';
        return text.replace(/\[\{([^}]+)\}\]/g, (match, token) => {
            const parts = token.split('|');
            const key = parts[0].trim();
            const fallback = parts[1] ? parts[1].trim() : '';
            let val = quantities[key] || fallback;
            if (!val) val = match;
            return wrapHtml ? `<strong class="step-gram-val">[${val}]</strong>` : `[${val}]`;
        });
    }

    function renderRecipesTable() {
        const all = getAllRecipes();
        const recipe = all.find(r => r.id === currentRecipeId) || all[0];
        if (!recipe || !activeFlour) return;

        const flourBasis = currentFlourBasis;
        const targetHydr = currentHydration;

        const totalWaterGrams = Math.round(flourBasis * (targetHydr / 100));
        DOM.displayTotalWater.textContent = `${totalWaterGrams}g (${targetHydr.toFixed(1)}%)`;

        DOM.recipeTableBody.innerHTML = '';
        const computed = computeFormulaData(recipe, flourBasis, targetHydr, currentLoavesCount, activeFlour, currentFormatMode);

        computed.rows.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${row.item}</strong></td>
                <td class="col-grams">${row.grams}g</td>
                <td class="col-pct">${row.pct}%</td>
                <td class="recipe-desc-text" style="font-weight: 600; color: var(--text-primary);">${row.originalWeight}</td>
                <td><small>${row.note}</small></td>
            `;
            DOM.recipeTableBody.appendChild(tr);
        });

        DOM.displayPortionEstimate.textContent = `(~${computed.pieceGrams}g each)`;

        // Render dynamic steps synchronized with current batch scale & hydration
        renderRecipeSteps(recipe, computed.quantities);

        // Keep active bake synced ONLY if baking the currently selected recipe
        if (bakingState.active && bakingState.recipe && bakingState.recipe.id === recipe.id) {
            bakingState.flourBasis = currentFlourBasis;
            bakingState.loavesCount = currentLoavesCount;
            bakingState.hydration = currentHydration;
            bakingState.flourId = activeFlour.id;
            bakingState.flourName = activeFlour.name;
            if (bakingState.overlayOpen) {
                renderBakingStep(bakingState.stepIndex, { preserveTimer: true });
            }
            updateActiveBakeBanner();
        }
    }

    function renderRecipeSteps(recipe, precomputedQuantities) {
        if (!DOM.recipeStepsList || !recipe || !recipe.steps) return;
        DOM.recipeStepsList.innerHTML = '';

        const quantities = precomputedQuantities || calculateRecipeQuantities(recipe, currentFlourBasis, currentHydration, currentLoavesCount);

        recipe.steps.forEach((step, idx) => {
            const card = document.createElement('div');
            card.className = 'phase-step-item';
            card.innerHTML = `
                <div class="phase-step-header">
                    <span class="phase-step-name">Phase ${idx + 1}: ${step.title}</span>
                    <span class="phase-step-time">${step.time || ''}</span>
                </div>
                <div class="phase-step-desc">${resolveStepText(step.text, quantities, true)}</div>
                ${step.cues ? `<div class="phase-step-cues"><strong>Sensory Cues:</strong> ${step.cues}</div>` : ''}
            `;
            DOM.recipeStepsList.appendChild(card);
        });
    }

    // =========================================================================
    // HYDRATION UI EVALUATION
    // =========================================================================
    function updateHydrationUI() {
        const val = parseFloat(DOM.sliderHydration.value) || 70.5;
        currentHydration = val;
        DOM.valHydrationDisplay.textContent = `${val.toFixed(1)}%`;
        DOM.telemetryHydr.textContent = `${val.toFixed(1)}%`;

        const totalWater = Math.round(currentFlourBasis * (val / 100));
        DOM.displayTotalWater.textContent = `${totalWater}g (${val.toFixed(1)}%)`;

        if (!activeFlour) return;

        const rec = activeFlour.rec_hydration;
        const max = activeFlour.max_safe_hydration;
        const badge = DOM.hydrZoneBadge;

        if (val < activeFlour.min_safe_hydration) {
            badge.textContent = `Zone 1: Stiff (< ${activeFlour.min_safe_hydration}%)`;
            badge.style.backgroundColor = "rgba(100, 116, 139, 0.2)";
            badge.style.color = "#94a3b8";
        } else if (val <= rec + 1.0 && val >= rec - 1.5) {
            badge.textContent = `Sweet Spot (${rec}%) for ${activeFlour.name}`;
            badge.style.backgroundColor = "rgba(16, 185, 129, 0.2)";
            badge.style.color = "#34d399";
        } else if (val <= max) {
            badge.textContent = `Zone 2: High Hydration (Late Bassinage Required)`;
            badge.style.backgroundColor = "rgba(245, 158, 11, 0.2)";
            badge.style.color = "#fbbf24";
        } else {
            badge.textContent = `Zone 3: Puddle Limit Exceeded (> ${max}%)`;
            badge.style.backgroundColor = "rgba(239, 68, 68, 0.2)";
            badge.style.color = "#f87171";
        }
    }

    // =========================================================================
    // WAKE LOCK, NOTIFICATIONS, AUDIO UNLOCK, & .ICS PHONE ALARM EXPORT
    // =========================================================================
    function unlockAudioContext() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            if (!sharedAudioCtx) {
                sharedAudioCtx = new AudioCtx();
            }
            if (sharedAudioCtx.state === 'suspended') {
                sharedAudioCtx.resume().catch(() => {});
            }
            const buffer = sharedAudioCtx.createBuffer(1, 1, 22050);
            const src = sharedAudioCtx.createBufferSource();
            src.buffer = buffer;
            src.connect(sharedAudioCtx.destination);
            src.start(0);
        } catch (err) {
            // AudioContext unavailable or blocked
        }
    }

    async function requestWakeLock() {
        if (!('wakeLock' in navigator) || !bakingState.wakeLockPreferred || !bakingState.overlayOpen) {
            updateWakeLockToggleUI();
            return;
        }
        try {
            if (document.visibilityState === 'visible' && !wakeLockSentinel) {
                wakeLockSentinel = await navigator.wakeLock.request('screen');
                wakeLockSentinel.addEventListener('release', () => {
                    wakeLockSentinel = null;
                    updateWakeLockToggleUI();
                });
            }
        } catch (err) {
            wakeLockSentinel = null;
        }
        updateWakeLockToggleUI();
    }

    async function releaseWakeLock() {
        try {
            if (wakeLockSentinel) {
                await wakeLockSentinel.release();
                wakeLockSentinel = null;
            }
        } catch (err) {
            wakeLockSentinel = null;
        }
        updateWakeLockToggleUI();
    }

    function updateWakeLockToggleUI() {
        if (!DOM.bmWakelockToggle) return;
        if (!('wakeLock' in navigator)) {
            DOM.bmWakelockToggle.classList.add('hidden');
            return;
        }
        DOM.bmWakelockToggle.classList.remove('hidden');
        const isLit = Boolean(wakeLockSentinel && bakingState.wakeLockPreferred);
        DOM.bmWakelockToggle.classList.toggle('active', bakingState.wakeLockPreferred);
        DOM.bmWakelockToggle.classList.toggle('inactive', !bakingState.wakeLockPreferred);
        DOM.bmWakelockToggle.textContent = bakingState.wakeLockPreferred
            ? (isLit ? '☀️ Screen Awake' : '☀️ Awake On')
            : '🌙 Awake Off';
    }

    function updateNotificationToggleUI() {
        if (!DOM.bmNotifyToggle) return;
        if (!('Notification' in window)) {
            DOM.bmNotifyToggle.classList.add('hidden');
            return;
        }
        DOM.bmNotifyToggle.classList.remove('hidden');
        const perm = Notification.permission;
        if (perm === 'granted') {
            DOM.bmNotifyToggle.textContent = '🔔 Alerts On';
            DOM.bmNotifyToggle.classList.add('active');
            DOM.bmNotifyToggle.classList.remove('inactive');
        } else if (perm === 'denied') {
            DOM.bmNotifyToggle.textContent = '🔕 Alerts Blocked';
            DOM.bmNotifyToggle.classList.remove('active');
            DOM.bmNotifyToggle.classList.add('inactive');
        } else {
            DOM.bmNotifyToggle.textContent = '🔔 Enable Alerts';
            DOM.bmNotifyToggle.classList.remove('active');
            DOM.bmNotifyToggle.classList.add('inactive');
        }
    }

    async function requestNotificationPermission() {
        if (!('Notification' in window)) return;
        if (Notification.permission === 'default') {
            try {
                await Notification.requestPermission();
            } catch (err) {
                console.warn('Notification permission request failed:', err);
            }
        } else if (Notification.permission === 'denied') {
            alert('Browser notifications are blocked in site settings. For reliable alarms while your phone sleeps, tap "Add Phone Alarm / Calendar Reminder (.ics)" below the timer.');
        }
        updateNotificationToggleUI();
    }

    function updateSoundToggleUI() {
        if (!DOM.bmSoundToggle) return;
        DOM.bmSoundToggle.style.opacity = bakingState.soundEnabled ? '1' : '0.45';
        DOM.bmSoundToggle.textContent = bakingState.soundEnabled ? '🔊' : '🔇';
    }

    function formatIcsDateUTC(ms) {
        const d = new Date(ms);
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
    }

    function buildIcsContent(step, recipe, startMs, endMs) {
        const clean = (str) => String(str || '').replace(/\r?\n/g, ' ').replace(/([,;\\])/g, '\\$1');
        const summary = clean(`🥖 Bread Guru: ${step.title}`);
        const desc = clean(`${recipe.title} — ${step.cues || step.text || 'Check your dough now.'}`);
        const uid = `breadguru-${Date.now()}@dkaszas.github.io`;
        return [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Bread Guru//Artisan Timer//EN',
            'BEGIN:VEVENT',
            `UID:${uid}`,
            `DTSTAMP:${formatIcsDateUTC(startMs)}`,
            `DTSTART:${formatIcsDateUTC(endMs)}`,
            `DTEND:${formatIcsDateUTC(endMs + 60000)}`,
            `SUMMARY:${summary}`,
            `DESCRIPTION:${desc}`,
            'BEGIN:VALARM',
            'TRIGGER:PT0M',
            'ACTION:DISPLAY',
            `DESCRIPTION:${summary}`,
            'END:VALARM',
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');
    }

    function exportStepCalendarAlarm() {
        if (!bakingState.recipe) return;
        const step = bakingState.recipe.steps[bakingState.stepIndex];
        if (!step) return;
        const now = Date.now();
        const targetEnd = (bakingState.timerRunning && bakingState.timerEndTime)
            ? bakingState.timerEndTime
            : (now + Math.max(60, bakingState.timerRemainingSeconds) * 1000);
        const icsText = buildIcsContent(step, bakingState.recipe, now, targetEnd);
        const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bread-guru-step-${bakingState.stepIndex + 1}.ics`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // =========================================================================
    // IMMERSIVE BAKING MODE ENGINE (PERSISTENT & WALL-CLOCK PROOF)
    // =========================================================================
    function startBakingMode(recipe) {
        if (!recipe || !recipe.steps || recipe.steps.length === 0) {
            alert('Recipe has no defined step-by-step procedure.');
            return;
        }

        // If the same recipe already has an active session in progress, resume instead of wiping
        if (bakingState.active && bakingState.recipe && bakingState.recipe.id === recipe.id) {
            openBakingOverlay(false);
            return;
        }

        unlockAudioContext();
        stopAlarm();

        bakingState.active = true;
        bakingState.overlayOpen = true;
        bakingState.recipe = recipe;
        bakingState.flourId = activeFlour ? activeFlour.id : 't65_bio';
        bakingState.flourName = activeFlour ? activeFlour.name : 'T65';
        bakingState.flourBasis = currentFlourBasis;
        bakingState.loavesCount = currentLoavesCount;
        bakingState.hydration = currentHydration;
        bakingState.stepIndex = 0;
        bakingState.completedSteps = [];
        bakingState.timerRunning = false;
        bakingState.timerEndTime = null;
        bakingState.timerExpiredAt = null;
        bakingState.alarmAcknowledged = false;
        clearInterval(bakingState.timerInterval);

        openBakingOverlay(false);
        renderBakingStep(0);
        updateActiveBakeBanner();
        saveAppState();
    }

    function openBakingOverlay(isRestore) {
        if (!bakingState.recipe) return;
        unlockAudioContext();
        bakingState.overlayOpen = true;
        DOM.bakingModeOverlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden';

        renderBakingStep(bakingState.stepIndex, { preserveTimer: true });
        requestWakeLock();
        updateNotificationToggleUI();
        updateSoundToggleUI();
        updateActiveBakeBanner();

        if (!isRestore) saveAppState();
    }

    function minimizeBakingMode() {
        DOM.bakingModeOverlay.classList.add('hidden');
        document.body.style.overflow = '';
        bakingState.overlayOpen = false;
        releaseWakeLock();
        updateActiveBakeBanner();
        saveAppState();
    }

    function endBakingSession(skipConfirm = false) {
        if (!skipConfirm && bakingState.active && (bakingState.timerRunning || bakingState.stepIndex > 0 || bakingState.completedSteps.length > 0)) {
            if (!confirm('End your active bake session and clear the timer?')) {
                return;
            }
        }
        clearInterval(bakingState.timerInterval);
        bakingState.timerInterval = null;
        stopAlarm();
        releaseWakeLock();

        bakingState.active = false;
        bakingState.overlayOpen = false;
        bakingState.recipe = null;
        bakingState.stepIndex = 0;
        bakingState.completedSteps = [];
        bakingState.timerRunning = false;
        bakingState.timerEndTime = null;
        bakingState.timerExpiredAt = null;
        bakingState.alarmAcknowledged = false;

        DOM.bakingModeOverlay.classList.add('hidden');
        document.body.style.overflow = '';
        if (DOM.activeBakeBanner) DOM.activeBakeBanner.classList.add('hidden');
        saveAppState();
    }

    function getBakingFlourProfile() {
        if (typeof FLOUR_PROFILES !== 'undefined' && bakingState.flourId) {
            const found = FLOUR_PROFILES.find(f => f.id === bakingState.flourId);
            if (found) return found;
        }
        return activeFlour;
    }

    function renderStepPills(recipe, currentIdx) {
        if (!DOM.bmStepPills || !recipe || !recipe.steps) return;
        DOM.bmStepPills.innerHTML = '';

        recipe.steps.forEach((st, idx) => {
            const btn = document.createElement('button');
            const isCompleted = bakingState.completedSteps.includes(idx);
            const isActive = (idx === currentIdx);
            btn.className = `bm-step-pill-btn ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}`;
            const shortTitle = st.title.length > 22 ? st.title.slice(0, 21) + '…' : st.title;
            btn.textContent = `${isCompleted ? '✓ ' : ''}${idx + 1}. ${shortTitle}`;
            btn.addEventListener('click', () => {
                if (idx === bakingState.stepIndex) return;
                if (bakingState.timerRunning && !confirm('Switch steps and reset the active step timer?')) {
                    return;
                }
                renderBakingStep(idx);
            });
            DOM.bmStepPills.appendChild(btn);
        });
    }

    function renderBakingStep(idx, options = {}) {
        const preserveTimer = Boolean(options.preserveTimer);
        const recipe = bakingState.recipe;
        if (!recipe || idx < 0 || idx >= recipe.steps.length) return;

        bakingState.stepIndex = idx;
        const step = recipe.steps[idx];

        const bakeFlour = getBakingFlourProfile();
        const quantities = calculateRecipeQuantities(
            recipe,
            bakingState.flourBasis || currentFlourBasis,
            bakingState.hydration || currentHydration,
            bakingState.loavesCount || currentLoavesCount,
            bakeFlour
        );

        DOM.bmRecipeName.textContent = recipe.title;
        DOM.bmRecipeSpecs.textContent = `${recipe.book || 'Bread Guru'} • ${bakingState.flourBasis}g Flour • ${bakingState.hydration}% Hydr • ${bakingState.flourName || bakeFlour?.name || 'T65'}`;
        DOM.bmStepBadge.textContent = step.phase ? `Phase ${idx + 1}: ${step.phase}` : `Phase ${idx + 1}`;
        DOM.bmStepCounter.textContent = `Step ${idx + 1} of ${recipe.steps.length}`;
        DOM.bmStepTitle.textContent = step.title;
        DOM.bmStepInstructions.innerHTML = resolveStepText(step.text, quantities, true);
        DOM.bmStepCues.textContent = step.cues || 'Follow tactile resistance and visual volume expansion.';

        const pct = ((idx + 1) / recipe.steps.length) * 100;
        DOM.bmProgressFill.style.width = `${pct}%`;

        renderStepPills(recipe, idx);

        DOM.bmBtnPrev.disabled = (idx === 0);
        DOM.bmBtnComplete.textContent = (idx === recipe.steps.length - 1) ? 'Finish Bake 🎉' : 'Complete & Next Step ▶';

        if (!preserveTimer) {
            stopAlarm();
            clearInterval(bakingState.timerInterval);
            bakingState.timerInterval = null;
            bakingState.timerRunning = false;
            bakingState.timerEndTime = null;
            bakingState.timerExpiredAt = null;
            bakingState.alarmAcknowledged = false;
            bakingState.timerTotalSeconds = step.timer_seconds || 1800;
            bakingState.timerRemainingSeconds = bakingState.timerTotalSeconds;
        }

        updateTimerDisplay();
        if (!isRestoringState) {
            updateActiveBakeBanner();
            saveAppState();
        }
    }

    function formatClockHHMM(ms) {
        const d = new Date(ms);
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    function formatDurationClock(totalSeconds) {
        const safe = Math.max(0, Math.floor(totalSeconds));
        const hrs = Math.floor(safe / 3600);
        const mins = Math.floor((safe % 3600) / 60);
        const secs = safe % 60;
        if (hrs > 0) {
            return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    function reconcileTimerFromClock(fromResume = false) {
        if (!bakingState.active) return;

        if (bakingState.timerRunning && bakingState.timerEndTime) {
            const diff = Math.ceil((bakingState.timerEndTime - Date.now()) / 1000);
            if (diff <= 0) {
                bakingState.timerExpiredAt = bakingState.timerEndTime;
                bakingState.timerRunning = false;
                bakingState.timerEndTime = null;
                bakingState.timerRemainingSeconds = 0;
                updateTimerDisplay();
                updateActiveBakeBanner();
                if (!bakingState.alarmAcknowledged) {
                    triggerStepAlarm(fromResume);
                }
                saveAppState();
            } else {
                bakingState.timerRemainingSeconds = diff;
                updateTimerDisplay();
                updateActiveBakeBanner();
            }
        } else if (bakingState.timerExpiredAt) {
            bakingState.timerRemainingSeconds = 0;
            updateTimerDisplay();
            updateActiveBakeBanner();
            if (fromResume && !bakingState.alarmAcknowledged && DOM.bmAlarmModal && DOM.bmAlarmModal.classList.contains('hidden')) {
                triggerStepAlarm(true);
            }
        }
    }

    function startTimerTicker() {
        if (bakingState.timerInterval) clearInterval(bakingState.timerInterval);
        bakingState.timerInterval = setInterval(() => {
            if (!bakingState.active || (!bakingState.timerRunning && !bakingState.timerExpiredAt)) {
                clearInterval(bakingState.timerInterval);
                bakingState.timerInterval = null;
                return;
            }
            reconcileTimerFromClock(false);
        }, 500);
    }

    function toggleTimer() {
        unlockAudioContext();
        stopAlarm();

        if (bakingState.timerRunning) {
            // Pause: capture exact remaining seconds from wall clock
            if (bakingState.timerEndTime) {
                bakingState.timerRemainingSeconds = Math.max(0, Math.ceil((bakingState.timerEndTime - Date.now()) / 1000));
            }
            clearInterval(bakingState.timerInterval);
            bakingState.timerInterval = null;
            bakingState.timerRunning = false;
            bakingState.timerEndTime = null;
            updateTimerDisplay();
            updateActiveBakeBanner();
            saveAppState();
        } else {
            // Start / Resume
            if (bakingState.timerRemainingSeconds <= 0) {
                const step = bakingState.recipe?.steps?.[bakingState.stepIndex];
                bakingState.timerRemainingSeconds = step?.timer_seconds || 1800;
            }
            bakingState.alarmAcknowledged = false;
            bakingState.timerExpiredAt = null;
            bakingState.timerRunning = true;
            bakingState.timerEndTime = Date.now() + (bakingState.timerRemainingSeconds * 1000);
            updateTimerDisplay();
            updateActiveBakeBanner();
            startTimerTicker();
            saveAppState();
        }
    }

    function resetTimer() {
        stopAlarm();
        clearInterval(bakingState.timerInterval);
        bakingState.timerInterval = null;
        bakingState.timerRunning = false;
        bakingState.timerEndTime = null;
        bakingState.timerExpiredAt = null;
        bakingState.alarmAcknowledged = false;
        const step = bakingState.recipe?.steps?.[bakingState.stepIndex];
        bakingState.timerTotalSeconds = step?.timer_seconds || 1800;
        bakingState.timerRemainingSeconds = bakingState.timerTotalSeconds;
        updateTimerDisplay();
        updateActiveBakeBanner();
        saveAppState();
    }

    function adjustTimer(deltaSeconds) {
        unlockAudioContext();
        if (bakingState.timerExpiredAt && deltaSeconds > 0) {
            stopAlarm();
            bakingState.timerExpiredAt = null;
            bakingState.alarmAcknowledged = false;
        }
        bakingState.timerRemainingSeconds = Math.max(0, bakingState.timerRemainingSeconds + deltaSeconds);
        if (bakingState.timerRunning) {
            bakingState.timerEndTime = Date.now() + (bakingState.timerRemainingSeconds * 1000);
            reconcileTimerFromClock(false);
        } else {
            updateTimerDisplay();
            updateActiveBakeBanner();
        }
        saveAppState();
    }

    function updateTimerDisplay() {
        if (!DOM.bmTimerDisplay) return;
        DOM.bmTimerDisplay.textContent = formatDurationClock(bakingState.timerRemainingSeconds);

        if (bakingState.timerRunning && bakingState.timerEndTime) {
            DOM.bmTimerStatus.textContent = 'RUNNING';
            if (DOM.bmTimerEta) {
                DOM.bmTimerEta.textContent = `Ends at ${formatClockHHMM(bakingState.timerEndTime)}`;
                DOM.bmTimerEta.classList.remove('is-overdue');
            }
            DOM.bmBtnToggleTimer.classList.add('running');
            DOM.bmBtnToggleTimer.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg><span>Pause</span>';
        } else if (bakingState.timerExpiredAt) {
            const overdueSecs = Math.max(0, Math.floor((Date.now() - bakingState.timerExpiredAt) / 1000));
            DOM.bmTimerStatus.textContent = bakingState.alarmAcknowledged ? 'STEP COMPLETE (STAYING ON STEP)' : 'TIME UP!';
            if (DOM.bmTimerEta) {
                DOM.bmTimerEta.textContent = `Ended at ${formatClockHHMM(bakingState.timerExpiredAt)} (+${formatDurationClock(overdueSecs)} ago)`;
                DOM.bmTimerEta.classList.add('is-overdue');
            }
            DOM.bmBtnToggleTimer.classList.remove('running');
            DOM.bmBtnToggleTimer.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg><span>Restart</span>';
        } else if (bakingState.timerRemainingSeconds < bakingState.timerTotalSeconds && bakingState.timerRemainingSeconds > 0) {
            DOM.bmTimerStatus.textContent = 'PAUSED';
            if (DOM.bmTimerEta) {
                DOM.bmTimerEta.textContent = `Paused • ${formatDurationClock(bakingState.timerRemainingSeconds)} left`;
                DOM.bmTimerEta.classList.remove('is-overdue');
            }
            DOM.bmBtnToggleTimer.classList.remove('running');
            DOM.bmBtnToggleTimer.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg><span>Resume</span>';
        } else {
            DOM.bmTimerStatus.textContent = 'READY';
            if (DOM.bmTimerEta) {
                DOM.bmTimerEta.textContent = `Duration: ${formatDurationClock(bakingState.timerRemainingSeconds)}`;
                DOM.bmTimerEta.classList.remove('is-overdue');
            }
            DOM.bmBtnToggleTimer.classList.remove('running');
            DOM.bmBtnToggleTimer.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg><span>Start</span>';
        }
    }

    function updateActiveBakeBanner() {
        if (!DOM.activeBakeBanner) return;
        if (!bakingState.active || !bakingState.recipe) {
            DOM.activeBakeBanner.classList.add('hidden');
            return;
        }

        const step = bakingState.recipe.steps[bakingState.stepIndex];
        DOM.activeBakeBanner.classList.remove('hidden');
        DOM.abRecipeTitle.textContent = bakingState.recipe.title;
        DOM.abStepLabel.textContent = `Step ${bakingState.stepIndex + 1} of ${bakingState.recipe.steps.length} • ${step ? step.title : ''}`;

        if (bakingState.timerExpiredAt && !bakingState.alarmAcknowledged) {
            const overdueSecs = Math.max(0, Math.floor((Date.now() - bakingState.timerExpiredAt) / 1000));
            DOM.abTimerReadout.textContent = `DONE +${formatDurationClock(overdueSecs)}`;
            DOM.activeBakeBanner.classList.add('is-overdue');
        } else if (bakingState.timerRunning && bakingState.timerEndTime) {
            DOM.abTimerReadout.textContent = `${formatDurationClock(bakingState.timerRemainingSeconds)} (${formatClockHHMM(bakingState.timerEndTime)})`;
            DOM.activeBakeBanner.classList.remove('is-overdue');
        } else {
            DOM.abTimerReadout.textContent = `${formatDurationClock(bakingState.timerRemainingSeconds)} (Paused)`;
            DOM.activeBakeBanner.classList.remove('is-overdue');
        }
    }

    function sendTimerSystemNotification(step) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        const title = `🥖 Bread Guru: ${step.title}`;
        const options = {
            body: step.cues || `Step ${bakingState.stepIndex + 1} timer finished for ${bakingState.recipe.title}.`,
            tag: 'bread-guru-step-alarm',
            renotify: true
        };
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready
                .then((reg) => reg.showNotification(title, options))
                .catch(() => {
                    try { new Notification(title, options); } catch (_) {}
                });
        } else {
            try { new Notification(title, options); } catch (_) {}
        }
    }

    function stopAlarm() {
        if (bakingState.alarmInterval) {
            clearInterval(bakingState.alarmInterval);
            bakingState.alarmInterval = null;
        }
        if (DOM.bmAlarmModal) {
            DOM.bmAlarmModal.classList.add('hidden');
        }
    }

    function triggerStepAlarm(fromResume = false) {
        if (!bakingState.recipe) return;
        const step = bakingState.recipe.steps[bakingState.stepIndex];
        if (!step) return;

        DOM.bmTimerStatus.textContent = 'TIME UP!';
        DOM.bmAlarmTitle.textContent = `Phase Complete: ${step.title}`;
        const overdueNote = (fromResume && bakingState.timerExpiredAt)
            ? ` (Timer ended at ${formatClockHHMM(bakingState.timerExpiredAt)})`
            : '';
        DOM.bmAlarmDesc.textContent = `${step.cues || 'Check your dough and proceed to the next step.'}${overdueNote}`;

        if (!bakingState.overlayOpen) {
            openBakingOverlay(true);
        }
        DOM.bmAlarmModal.classList.remove('hidden');

        sendTimerSystemNotification(step);
        playProceduralChime();
        if (!bakingState.alarmInterval) {
            bakingState.alarmInterval = setInterval(playProceduralChime, 4000);
        }

        if (navigator.vibrate) {
            try { navigator.vibrate([400, 200, 400, 200, 800]); } catch (_) {}
        }
    }

    function playProceduralChime() {
        if (!bakingState.soundEnabled) return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            if (!sharedAudioCtx) {
                sharedAudioCtx = new AudioCtx();
            }
            const playNotes = () => {
                const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
                const startBase = sharedAudioCtx.currentTime;
                notes.forEach((freq, idx) => {
                    const osc = sharedAudioCtx.createOscillator();
                    const gain = sharedAudioCtx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.32, startBase + (idx * 0.14));
                    gain.gain.exponentialRampToValueAtTime(0.001, startBase + (idx * 0.14) + 0.75);
                    osc.connect(gain);
                    gain.connect(sharedAudioCtx.destination);
                    osc.start(startBase + (idx * 0.14));
                    osc.stop(startBase + (idx * 0.14) + 0.8);
                });
            };
            if (sharedAudioCtx.state === 'suspended') {
                sharedAudioCtx.resume().then(playNotes).catch(() => {});
            } else {
                playNotes();
            }
        } catch (e) {
            console.warn('Audio chime error', e);
        }
    }

    function handleForegroundResume() {
        if (document.visibilityState && document.visibilityState !== 'visible') return;
        if (bakingState.active) {
            reconcileTimerFromClock(true);
            if (bakingState.overlayOpen) {
                requestWakeLock();
            }
        }
    }

    function completeAndAdvanceStep() {
        if (!bakingState.recipe) return;
        stopAlarm();
        bakingState.alarmAcknowledged = true;
        if (!bakingState.completedSteps.includes(bakingState.stepIndex)) {
            bakingState.completedSteps.push(bakingState.stepIndex);
        }
        if (bakingState.stepIndex < bakingState.recipe.steps.length - 1) {
            renderBakingStep(bakingState.stepIndex + 1);
        } else {
            alert('🎉 Congratulations! You have completed this bake according to master artisanal methodology.');
            endBakingSession(true);
        }
    }

    // =========================================================================
    // EVENT BINDINGS
    // =========================================================================
    function bindEvents() {
        // Tab Navigation
        DOM.navPills.forEach(pill => {
            pill.addEventListener('click', () => {
                switchTab(pill.dataset.tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
                saveAppState();
            });
        });

        // Format Switcher
        DOM.btnFormatBaguette.addEventListener('click', () => setFormatMode('baguette'));
        DOM.btnFormatBoule.addEventListener('click', () => setFormatMode('boule'));

        // Settings Modal
        DOM.settingsBtn.addEventListener('click', () => DOM.settingsModal.classList.remove('hidden'));
        DOM.btnCloseSettings.addEventListener('click', () => DOM.settingsModal.classList.add('hidden'));
        DOM.btnSaveSettings.addEventListener('click', () => {
            const key = DOM.geminiKey.value.trim();
            const model = DOM.modelPreference.value;
            localStorage.setItem('baguette_gemini_key', key);
            localStorage.setItem('baguette_gemini_model', model);
            selectedModel = model;
            updateModelUI(model);
            DOM.settingsStatus.textContent = 'Settings saved successfully!';
            setTimeout(() => {
                DOM.settingsStatus.textContent = '';
                DOM.settingsModal.classList.add('hidden');
            }, 1200);
        });

        // Flour Selection
        [DOM.headerFlourSelector, DOM.recipeFlourSelector].forEach(sel => {
            sel.addEventListener('change', (e) => setFlourProfile(e.target.value, true));
        });

        DOM.inputProtein.addEventListener('input', (e) => {
            if (activeFlour) {
                activeFlour.protein = parseFloat(e.target.value) || 11.5;
                DOM.telemetryProtein.textContent = `${activeFlour.protein.toFixed(1)}%`;
                renderRecipesTable();
                saveAppState();
            }
        });

        DOM.selectBio.addEventListener('change', (e) => {
            if (activeFlour) {
                activeFlour.is_bio = (e.target.value === 'true');
                renderRecipesTable();
                saveAppState();
            }
        });

        // Hydration Slider
        DOM.sliderHydration.addEventListener('input', () => {
            updateHydrationUI();
            renderRecipesTable();
            saveAppState();
        });

        // Batch Scaler
        DOM.inputFlourBasis.addEventListener('input', (e) => {
            currentFlourBasis = Math.max(100, parseInt(e.target.value, 10) || 500);
            updateHydrationUI();
            renderRecipesTable();
            saveAppState();
        });

        DOM.btnDecLoaves.addEventListener('click', () => {
            if (currentLoavesCount > 1) {
                currentLoavesCount--;
                DOM.displayLoaves.textContent = currentLoavesCount;
                currentFlourBasis = Math.round(currentLoavesCount * (currentFormatMode === 'baguette' ? 166 : 250));
                DOM.inputFlourBasis.value = currentFlourBasis;
                updateHydrationUI();
                renderRecipesTable();
                saveAppState();
            }
        });

        DOM.btnIncLoaves.addEventListener('click', () => {
            if (currentLoavesCount < 24) {
                currentLoavesCount++;
                DOM.displayLoaves.textContent = currentLoavesCount;
                currentFlourBasis = Math.round(currentLoavesCount * (currentFormatMode === 'baguette' ? 166 : 250));
                DOM.inputFlourBasis.value = currentFlourBasis;
                updateHydrationUI();
                renderRecipesTable();
                saveAppState();
            }
        });

        // Active Bake Banner Controls
        if (DOM.btnResumeBake) {
            DOM.btnResumeBake.addEventListener('click', () => {
                openBakingOverlay(false);
            });
        }
        if (DOM.btnEndBakeBanner) {
            DOM.btnEndBakeBanner.addEventListener('click', () => endBakingSession(false));
        }

        // Start Baking Mode Button
        DOM.btnStartBakingMode.addEventListener('click', () => {
            const all = getAllRecipes();
            const rec = all.find(r => r.id === currentRecipeId) || all[0];
            if (rec) startBakingMode(rec);
        });

        // Baking Mode Controls
        if (DOM.bmMinimizeBtn) {
            DOM.bmMinimizeBtn.addEventListener('click', minimizeBakingMode);
        }
        DOM.bmCloseBtn.addEventListener('click', () => endBakingSession(false));
        DOM.bmBtnToggleTimer.addEventListener('click', toggleTimer);
        DOM.bmBtnResetTimer.addEventListener('click', resetTimer);
        DOM.bmBtnAdd5.addEventListener('click', () => adjustTimer(300));
        DOM.bmBtnSub5.addEventListener('click', () => adjustTimer(-300));
        if (DOM.bmBtnCalendarAlarm) {
            DOM.bmBtnCalendarAlarm.addEventListener('click', exportStepCalendarAlarm);
        }
        DOM.bmBtnPrev.addEventListener('click', () => renderBakingStep(bakingState.stepIndex - 1));
        DOM.bmBtnComplete.addEventListener('click', completeAndAdvanceStep);

        if (DOM.bmBtnAlarmNext) {
            DOM.bmBtnAlarmNext.addEventListener('click', completeAndAdvanceStep);
        }
        DOM.bmBtnDismissAlarm.addEventListener('click', () => {
            stopAlarm();
            bakingState.alarmAcknowledged = true;
            updateTimerDisplay();
            updateActiveBakeBanner();
            saveAppState();
        });

        DOM.bmSoundToggle.addEventListener('click', () => {
            unlockAudioContext();
            bakingState.soundEnabled = !bakingState.soundEnabled;
            updateSoundToggleUI();
            if (!bakingState.soundEnabled && bakingState.alarmInterval) {
                clearInterval(bakingState.alarmInterval);
                bakingState.alarmInterval = null;
            }
            saveAppState();
        });

        if (DOM.bmWakelockToggle) {
            DOM.bmWakelockToggle.addEventListener('click', () => {
                bakingState.wakeLockPreferred = !bakingState.wakeLockPreferred;
                if (bakingState.wakeLockPreferred) {
                    requestWakeLock();
                } else {
                    releaseWakeLock();
                }
                saveAppState();
            });
        }

        if (DOM.bmNotifyToggle) {
            DOM.bmNotifyToggle.addEventListener('click', requestNotificationPermission);
        }

        // Knowledge Base Chips
        DOM.kbChips.forEach(chip => {
            chip.addEventListener('click', () => {
                DOM.kbChips.forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                activeKbTopic = chip.dataset.kb;
                renderKBContent(activeKbTopic);
                saveAppState();
            });
        });

        // Page Lifecycle & Visibility Listeners (Hardens against OS tab suspension)
        window.addEventListener('pagehide', saveAppState);
        window.addEventListener('pageshow', handleForegroundResume);
        window.addEventListener('focus', handleForegroundResume);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                saveAppState();
            } else {
                handleForegroundResume();
            }
        });

        // Camera & Upload Handlers
        initImageUploadEvents();
    }

    // =========================================================================
    // IMAGE UPLOAD & MULTIMODAL DIAGNOSTICS
    // =========================================================================
    function initImageUploadEvents() {
        DOM.cameraInput.addEventListener('change', (e) => handleImageFiles(e.target.files));
        DOM.galleryInput.addEventListener('change', (e) => handleImageFiles(e.target.files));

        DOM.cameraPlaceholder.addEventListener('dragover', (e) => {
            e.preventDefault();
            DOM.cameraPlaceholder.classList.add('dragover');
        });
        DOM.cameraPlaceholder.addEventListener('dragleave', () => DOM.cameraPlaceholder.classList.remove('dragover'));
        DOM.cameraPlaceholder.addEventListener('drop', (e) => {
            e.preventDefault();
            DOM.cameraPlaceholder.classList.remove('dragover');
            handleImageFiles(e.dataTransfer.files);
        });

        DOM.btnClearResult.addEventListener('click', () => {
            DOM.diagnosticPanel.classList.add('hidden');
        });

        DOM.btnFlash.addEventListener('click', () => updateModelUI('gemini-2.5-flash'));
        DOM.btnPro.addEventListener('click', () => updateModelUI('gemini-2.5-pro'));

        DOM.btnAnalyze.addEventListener('click', runGeminiAnalysis);
    }

    function updateModelUI(model) {
        selectedModel = model;
        DOM.btnFlash.classList.toggle('active', model === 'gemini-2.5-flash');
        DOM.btnPro.classList.toggle('active', model === 'gemini-2.5-pro');
        DOM.activeModelDisplay.textContent = (model === 'gemini-2.5-flash') ? 'Gemini 2.5 Flash' : 'Gemini 2.5 Pro';
    }

    async function handleImageFiles(fileList) {
        if (!fileList || fileList.length === 0) return;

        DOM.loaderOverlay.classList.remove('hidden');
        DOM.loaderText.textContent = 'Optimizing photos...';

        try {
            for (let i = 0; i < fileList.length; i++) {
                const file = fileList[i];
                if (!file.type.startsWith('image/')) continue;
                const b64 = await resizeImageToBase64(file, 1600, 0.85);
                currentBase64Images.push(b64);
            }
            updateImagePreviews();
        } catch (err) {
            alert('Failed to process image: ' + err.message);
        } finally {
            DOM.loaderOverlay.classList.add('hidden');
        }
    }

    function resizeImageToBase64(file, maxDimension, quality) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    let w = img.width;
                    let h = img.height;
                    if (w > maxDimension || h > maxDimension) {
                        if (w > h) {
                            h = Math.round((h * maxDimension) / w);
                            w = maxDimension;
                        } else {
                            w = Math.round((w * maxDimension) / h);
                            h = maxDimension;
                        }
                    }
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    const dataUrl = canvas.toDataURL('image/jpeg', quality);
                    const base64 = dataUrl.split(',')[1];
                    resolve(base64);
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    function updateImagePreviews() {
        if (currentBase64Images.length > 0) {
            DOM.cameraPlaceholder.classList.add('hidden');
            DOM.previewContainer.classList.remove('hidden');
            DOM.imageBadge.classList.remove('hidden');
            DOM.imageBadge.textContent = `${currentBase64Images.length} PHOTO${currentBase64Images.length > 1 ? 'S' : ''}`;

            DOM.previewContainer.innerHTML = '';
            currentBase64Images.forEach((b64, idx) => {
                const item = document.createElement('div');
                item.className = 'preview-thumb-box';
                item.innerHTML = `
                    <img src="data:image/jpeg;base64,${b64}">
                    <button class="preview-remove-btn" data-idx="${idx}">&times;</button>
                `;
                DOM.previewContainer.appendChild(item);
            });

            DOM.previewContainer.querySelectorAll('.preview-remove-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(e.target.dataset.idx, 10);
                    currentBase64Images.splice(idx, 1);
                    updateImagePreviews();
                });
            });
        } else {
            DOM.cameraPlaceholder.classList.remove('hidden');
            DOM.previewContainer.classList.add('hidden');
            DOM.imageBadge.classList.add('hidden');
        }
    }

    async function runGeminiAnalysis() {
        const apiKey = localStorage.getItem('baguette_gemini_key') || localStorage.getItem('ml_gemini_key') || '';
        if (!apiKey) {
            alert('Please configure your Gemini API Key in Settings (gear icon in the top right).');
            DOM.settingsModal.classList.remove('hidden');
            return;
        }

        if (currentBase64Images.length === 0) {
            alert('Please snap or upload at least one photo of your baguette / boule crumb, crust, or dough.');
            return;
        }

        DOM.loaderOverlay.classList.remove('hidden');
        DOM.loaderText.textContent = 'Guru analyzing photometric crumb...';

        const all = getAllRecipes();
        const activeRec = all.find(r => r.id === currentRecipeId);

        const promptText = `You are the master Boulanger and Sourdough Guru.
Analyze the attached photo(s) of crumb, crust, ear/grigne, or dough.

CURRENT TELEMETRY:
- FORMAT: ${currentFormatMode.toUpperCase()}
- ACTIVE RECIPE: ${activeRec ? activeRec.title : 'Artisanal'} (${activeRec ? activeRec.book : ''})
- ACTIVE FLOUR: ${activeFlour.name} (${activeFlour.protein}% Protein, ${activeFlour.ash}% Ash, Bio: ${activeFlour.is_bio})
- TARGET HYDRATION: ${currentHydration}%
- USER NOTES: ${DOM.contextInput.value || 'None'}

Provide a rigorous diagnosis:
1. Primary Diagnostic Classification (Alveoli, Ear/Grigne, Blistering, Gluten Webbing)
2. Root Cause Analysis (Hydration, Fermentation kinetics, Shaping tension, Steam/Thermal mass)
3. Actionable Baking Prescriptions (Exact numerical adjustments for water, folds, timings)`;

        const contents = [
            {
                role: 'user',
                parts: [
                    { text: promptText },
                    ...currentBase64Images.map(b64 => ({
                        inlineData: {
                            mimeType: 'image/jpeg',
                            data: b64
                        }
                    }))
                ]
            }
        ];

        try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`;
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: contents })
            });

            if (!res.ok) {
                const errJson = await res.json();
                throw new Error(errJson.error?.message || `HTTP ${res.status}`);
            }

            const data = await res.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No diagnosis generated.';

            DOM.diagnosticPanel.classList.remove('hidden');
            DOM.diagnosticContent.innerHTML = renderMarkdown(text);
            DOM.diagnosticPanel.scrollIntoView({ behavior: 'smooth' });
        } catch (err) {
            alert('Gemini Analysis Failed: ' + err.message);
        } finally {
            DOM.loaderOverlay.classList.add('hidden');
        }
    }

    // Markdown Parser
    function renderKBContent(filename) {
        if (!DOM.kbMarkdownContent || typeof BAGUETTE_KB === 'undefined') return;
        const md = BAGUETTE_KB[filename] || '# Topic not found';
        DOM.kbMarkdownContent.innerHTML = renderMarkdown(md);
    }

    function renderMarkdown(md) {
        if (!md) return '';
        let html = md
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
        html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
        html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

        html = html.replace(/\|(.+)\|/g, function (match) {
            const cells = match.split('|').filter(c => c.trim().length > 0);
            if (match.includes('---')) return '';
            const row = cells.map(c => `<td>${c.trim()}</td>`).join('');
            return `<tr>${row}</tr>`;
        });
        html = html.replace(/(<tr>.*?<\/tr>(\s*<tr>.*?<\/tr>)*)/g, '<div class="table-responsive"><table class="scale-table">$1</table></div>');

        html = html.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
        html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>');
        html = html.replace(/\n\n+/g, '</p><p>');
        html = `<p>${html}</p>`;

        return html;
    }

    // Initialize application when DOM is ready
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
        } else {
            init();
        }
    }

})();

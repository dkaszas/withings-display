document.addEventListener('DOMContentLoaded', () => {
    const DOM = {
        app: document.getElementById('app'),
        cameraInput: document.getElementById('camera-input'),
        galleryInput: document.getElementById('gallery-input'),
        preview: document.getElementById('image-preview'),
        placeholder: document.getElementById('camera-placeholder'),
        contextInput: document.getElementById('context-input'),
        analyzeBtn: document.getElementById('analyze-btn'),
        settingsBtn: document.getElementById('settings-btn'),
        settingsModal: document.getElementById('settings-modal'),
        saveSettingsBtn: document.getElementById('save-settings-btn'),
        closeSettingsBtn: document.getElementById('close-settings-btn'),
        loader: document.getElementById('loader'),
        loaderText: document.getElementById('loader-text'),
        resultsCard: document.getElementById('results-card'),
        commitBtn: document.getElementById('commit-btn'),
        cancelBtn: document.getElementById('cancel-btn'),
        badge: document.getElementById('image-count-badge'),
        stardate: document.getElementById('stardate-display'),
        
        // Model toggles
        modelSelect: document.querySelector('.model-select'),
        btnFlash: document.getElementById('btn-flash'),
        btnPro: document.getElementById('btn-pro'),
        
        // Inputs
        geminiKey: document.getElementById('gemini-key'),
        githubPat: document.getElementById('github-pat'),
        githubRepo: document.getElementById('github-repo'),

        // Pillars
        pillar1: document.getElementById('pillar-bar-1'),
        pillar2: document.getElementById('pillar-bar-2'),
        pillar3: document.getElementById('pillar-bar-3'),
        pillar4: document.getElementById('pillar-bar-4'),
        pillar5: document.getElementById('pillar-bar-5'),

        // Navigation
        navBtn: document.getElementById('nav-btn'),
        databankNavBtn: document.getElementById('databank-nav-btn'),
        scannerView: document.getElementById('scanner-view'),
        tricorderView: document.getElementById('tricorder-view'),
        databankView: document.getElementById('databank-view'),

        // Omni-Panel
        omniInput: document.getElementById('omni-input'),
        omniBtn: document.getElementById('omni-btn'),
        omniClearBtn: document.getElementById('omni-clear-btn'),
        omniResponse: document.getElementById('omni-response'),

        // Sports View
        sportsNavBtn: document.getElementById('sports-nav-btn'),
        sportsView: document.getElementById('sports-view'),
        sportSelect: document.getElementById('sport-select'),
        sportDynamicInputs: document.getElementById('sport-dynamic-inputs'),
        sportTime: document.getElementById('sport-time'),
        sportContext: document.getElementById('sport-context'),
        sportSubmitBtn: document.getElementById('sport-submit-btn'),

        // Result values
        resConfidence: document.getElementById('res-confidence'),
        resFoodItems: document.getElementById('res-food-items'),
        resCals: document.getElementById('res-cals'),
        resPro: document.getElementById('res-pro'),
        resCarb: document.getElementById('res-carb'),
        resFat: document.getElementById('res-fat'),

        // Fasting View
        fastNavBtn: document.getElementById('fast-nav-btn'),
        fastView: document.getElementById('fast-view'),
        fastStartInput: document.getElementById('fast-start-input'),
        fastEndInput: document.getElementById('fast-end-input'),
        fastSaveBtn: document.getElementById('fast-save-btn'),
        fastNotifyBtn: document.getElementById('fast-notify-btn'),
        fastTestNotifyBtn: document.getElementById('fast-test-notify-btn'),
        fastNotifyStatus: document.getElementById('fast-notify-status'),
        fastTelemetryStatus: document.getElementById('fast-telemetry-status'),
        fastNtfyTopic: document.getElementById('fast-ntfy-topic'),
    };

    let currentBase64Images = [];
    let currentStream = null;
    let databankPreTriggered = false;
    let currentMacros = null;
    let imageLastModified = null;
    let selectedModel = 'gemini-2.5-flash';

    // Initialization
    function init() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js').catch(err => console.log('SW setup failed', err));
        }

        DOM.geminiKey.value = localStorage.getItem('ml_gemini_key') || '';
        DOM.githubPat.value = localStorage.getItem('ml_github_pat') || '';
        DOM.githubRepo.value = localStorage.getItem('ml_github_repo') || 'dkaszas/withings';
        
        if (!DOM.geminiKey.value || !DOM.githubPat.value) {
            DOM.settingsModal.classList.remove('hidden');
        }
        
        if (DOM.fastStartInput) DOM.fastStartInput.value = localStorage.getItem('ml_fast_start') || '13:00';
        if (DOM.fastEndInput) DOM.fastEndInput.value = localStorage.getItem('ml_fast_end') || '20:00';
        
        updateNotificationStatusUI();
        checkFastingNotificationSchedule();
        setInterval(checkFastingNotificationSchedule, 60000);

        updateStardate();
        setInterval(updateStardate, 60000);
    }

    function updateStardate() {
        if (!DOM.stardate) return;
        const now = new Date();
        const opts = { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false };
        const formatter = new Intl.DateTimeFormat('en-US', opts);
        const parts = formatter.formatToParts(now);
        let ds = {};
        parts.forEach(p => ds[p.type] = p.value);
        DOM.stardate.textContent = `${ds.year}${ds.month}${ds.day}.${ds.hour}${ds.minute}`;
    }

    function updateDynamicPillars() {
        if (!DOM.scannerView || DOM.scannerView.classList.contains('hidden')) return;
        
        DOM.pillar1.textContent = 'GALLERY'; DOM.pillar1.className = 'lcars-bar lcars-bar-standard bg-blue'; DOM.pillar1.style.cursor = 'pointer';
        DOM.pillar2.textContent = 'SENSOR'; DOM.pillar2.className = 'lcars-bar lcars-bar-standard bg-purple'; DOM.pillar2.style.cursor = 'pointer';
        
        // Default interaction bars
        DOM.pillar3.textContent = 'ANALYZE'; DOM.pillar3.className = 'lcars-bar lcars-bar-stretch bg-cyan'; DOM.pillar3.style.cursor = 'default';
        DOM.pillar4.textContent = ''; DOM.pillar4.className = 'lcars-bar lcars-bar-standard bg-peach'; DOM.pillar4.style.cursor = 'default';
        DOM.pillar5.textContent = ''; DOM.pillar5.className = 'lcars-bar lcars-bar-stretch bg-red'; DOM.pillar5.style.cursor = 'default';

        const hasImage = !DOM.preview.classList.contains('hidden');
        const hasText = DOM.contextInput.value.trim().length > 0;
        const canAnalyze = hasImage || hasText;
        const hasResults = !DOM.resultsCard.classList.contains('hidden');

        if (canAnalyze && !hasResults) {
            DOM.pillar3.style.flexGrow = '';
            DOM.pillar3.style.minHeight = '100px';
            DOM.pillar3.style.height = 'auto';

            DOM.pillar3.textContent = 'ANALYZE'; DOM.pillar3.className = 'lcars-bar lcars-bar-stretch bg-cyan'; DOM.pillar3.style.cursor = 'pointer';
            DOM.pillar5.textContent = 'ABORT'; DOM.pillar5.className = 'lcars-bar lcars-bar-stretch bg-red'; DOM.pillar5.style.cursor = 'pointer';
            DOM.analyzeBtn.disabled = false;
            DOM.analyzeBtn.classList.remove('hidden');
            DOM.contextInput.classList.remove('hidden');
            DOM.modelSelect.classList.remove('hidden');
        } 
        else if (hasResults) {
            DOM.pillar4.textContent = 'COMMIT'; DOM.pillar4.className = 'lcars-bar lcars-bar-standard bg-blue'; DOM.pillar4.style.cursor = 'pointer';
            DOM.pillar5.textContent = 'ABORT'; DOM.pillar5.className = 'lcars-bar lcars-bar-stretch bg-red'; DOM.pillar5.style.cursor = 'pointer';
            DOM.analyzeBtn.classList.add('hidden');
            DOM.contextInput.classList.add('hidden');
            DOM.modelSelect.classList.add('hidden');

            // Magic JS Vertical Splicing aligner - robust timing guarantees
            const alignPillars = () => {
                DOM.pillar3.style.flexGrow = '0';
                const p3Top = DOM.pillar3.getBoundingClientRect().top;
                const targetTop = DOM.commitBtn.getBoundingClientRect().top;
                const targetHeight = targetTop - p3Top - 2;
                if (targetHeight > 0) {
                    DOM.pillar3.style.minHeight = targetHeight + 'px';
                    DOM.pillar3.style.height = targetHeight + 'px';
                }
            };
            setTimeout(alignPillars, 50);
            setTimeout(alignPillars, 300);
            setTimeout(alignPillars, 800); // Super-safe fallback for slow mobile rendering
        } else {
            DOM.pillar3.style.flexGrow = '';
            DOM.pillar3.style.minHeight = '100px';
            DOM.pillar3.style.height = 'auto';

            DOM.analyzeBtn.disabled = true;
            DOM.analyzeBtn.classList.add('hidden');
            DOM.contextInput.classList.remove('hidden');
            DOM.modelSelect.classList.remove('hidden');
        }
    }

    function openView(target) {
        if (target !== 'scanner' && typeof stopLiveCamera === 'function') {
            stopLiveCamera();
        }
        window.history.replaceState(null, '', window.location.pathname + '#' + target);
        DOM.scannerView.classList.add('hidden');
        DOM.tricorderView.classList.add('hidden');
        DOM.databankView.classList.add('hidden');
        DOM.sportsView.classList.add('hidden');
        if (DOM.fastView) DOM.fastView.classList.add('hidden');
        
        DOM.navBtn.textContent = 'TRICORDER';
        DOM.navBtn.style.backgroundColor = 'var(--lcars-teal)';
        DOM.databankNavBtn.textContent = 'CHAT';
        DOM.databankNavBtn.style.backgroundColor = 'var(--lcars-dark-orange)';
        DOM.sportsNavBtn.textContent = 'ACTIVITY';
        DOM.sportsNavBtn.style.backgroundColor = 'var(--lcars-gold)';
        if (DOM.fastNavBtn) {
            DOM.fastNavBtn.textContent = 'FAST';
            DOM.fastNavBtn.style.backgroundColor = 'var(--lcars-emerald)';
        }
        
        DOM.app.classList.remove('tricorder-mode');
        DOM.pillar2.style.display = '';
        DOM.pillar4.style.display = '';
        DOM.pillar5.style.display = '';

        if (target === 'tricorder') {
            DOM.tricorderView.classList.remove('hidden');
            DOM.navBtn.textContent = 'SCANNER';
            DOM.navBtn.style.backgroundColor = 'var(--lcars-peach)';
            DOM.app.classList.add('tricorder-mode');
            const dashImg = document.getElementById('tricorder-dashboard-img');
            if (dashImg) dashImg.src = `../dashboard.png?v=${Date.now()}`;
            fetchDiagnostics();
        } else if (target === 'databank') {
            DOM.databankView.classList.remove('hidden');
            DOM.databankNavBtn.textContent = 'SCANNER';
            DOM.databankNavBtn.style.backgroundColor = 'var(--lcars-peach)';
            
            DOM.pillar1.textContent = 'PROMPT'; DOM.pillar1.className = 'lcars-bar lcars-bar-standard bg-emerald'; DOM.pillar1.style.cursor = 'pointer';
            DOM.pillar2.textContent = 'QUERY'; DOM.pillar2.className = 'lcars-bar lcars-bar-stretch bg-dark-orange'; DOM.pillar2.style.cursor = 'pointer';
            DOM.pillar3.textContent = 'CLEAR'; DOM.pillar3.className = 'lcars-bar lcars-bar-standard bg-red'; DOM.pillar3.style.cursor = 'pointer';
            DOM.pillar4.textContent = 'RESPONSE'; DOM.pillar4.className = 'lcars-bar lcars-bar-stretch bg-purple'; DOM.pillar4.style.cursor = 'pointer';
            if (DOM.omniResponse.classList.contains('hidden')) DOM.pillar4.style.display = 'none';
            else DOM.pillar4.style.display = '';
            DOM.pillar5.style.display = 'none';

            if (!databankPreTriggered) {
                databankPreTriggered = true;
                const condensedInput = "Status update on latest telemetry. Recommendations first.";
                DOM.omniInput.value = condensedInput;
            }

            const alignDatabankPillars = () => {
                if (DOM.databankView.classList.contains('hidden')) return;
                DOM.pillar2.style.flexGrow = '0';
                const p2Top = DOM.pillar2.getBoundingClientRect().top;
                const targetTop = DOM.omniClearBtn.getBoundingClientRect().top;
                const targetHeight = targetTop - p2Top - 2;
                if (targetHeight > 0) {
                    DOM.pillar2.style.minHeight = targetHeight + 'px';
                    DOM.pillar2.style.height = targetHeight + 'px';
                }

                if (!DOM.omniResponse.classList.contains('hidden') && DOM.pillar4.style.display !== 'none') {
                    DOM.pillar4.style.flexGrow = '0';
                    const p4Top = DOM.pillar4.getBoundingClientRect().top;
                    const rBottom = DOM.omniResponse.getBoundingClientRect().bottom;
                    const p4Height = rBottom - p4Top - 2;
                    if (p4Height > 0) {
                        DOM.pillar4.style.minHeight = p4Height + 'px';
                        DOM.pillar4.style.height = p4Height + 'px';
                    }
                }
            };
            window.alignDatabankPillars = alignDatabankPillars;
            setTimeout(alignDatabankPillars, 50);

        } else if (target === 'sports') {
            DOM.sportsView.classList.remove('hidden');
            DOM.sportsNavBtn.textContent = 'SCANNER';
            DOM.sportsNavBtn.style.backgroundColor = 'var(--lcars-peach)';
            
            fetchSportsTable();
            const sportImg = document.getElementById('sports-dashboard-img');
            if (sportImg) sportImg.src = `../sports_dashboard.png?v=${Date.now()}`;
            
            DOM.pillar1.textContent = 'TIME'; DOM.pillar1.className = 'lcars-bar lcars-bar-standard bg-cyan'; DOM.pillar1.style.cursor = 'pointer';
            DOM.pillar2.style.display = 'none';
            DOM.pillar3.textContent = 'ACTIVITY'; DOM.pillar3.className = 'lcars-bar lcars-bar-stretch bg-gold'; DOM.pillar3.style.cursor = 'pointer';
            DOM.pillar4.textContent = 'TRANSMIT'; DOM.pillar4.className = 'lcars-bar lcars-bar-standard bg-blue'; DOM.pillar4.style.cursor = 'pointer';
            DOM.pillar5.textContent = 'CLEAR'; DOM.pillar5.className = 'lcars-bar lcars-bar-stretch bg-red'; DOM.pillar5.style.cursor = 'pointer';

            const alignSportsPillars = () => {
                if (DOM.sportsView.classList.contains('hidden')) return;
                DOM.pillar3.style.flexGrow = '0';
                const p3Top = DOM.pillar3.getBoundingClientRect().top;
                const targetTop = DOM.sportSubmitBtn.getBoundingClientRect().top;
                const targetHeight = targetTop - p3Top - 2;
                if (targetHeight > 0) {
                    DOM.pillar3.style.minHeight = targetHeight + 'px';
                    DOM.pillar3.style.height = targetHeight + 'px';
                }
            };
            window.alignSportsPillars = alignSportsPillars; // bind globally for the select trigger

            setTimeout(alignSportsPillars, 50);
            setTimeout(alignSportsPillars, 300);
            setTimeout(alignSportsPillars, 800);

        } else if (target === 'fast') {
            if (DOM.fastView) DOM.fastView.classList.remove('hidden');
            if (DOM.fastNavBtn) {
                DOM.fastNavBtn.textContent = 'SCANNER';
                DOM.fastNavBtn.style.backgroundColor = 'var(--lcars-peach)';
            }
            
            DOM.pillar1.textContent = 'START'; DOM.pillar1.className = 'lcars-bar lcars-bar-standard bg-emerald'; DOM.pillar1.style.cursor = 'pointer';
            DOM.pillar2.textContent = 'END'; DOM.pillar2.className = 'lcars-bar lcars-bar-standard bg-cyan'; DOM.pillar2.style.cursor = 'pointer';
            DOM.pillar3.textContent = 'SAVE'; DOM.pillar3.className = 'lcars-bar lcars-bar-stretch bg-emerald'; DOM.pillar3.style.cursor = 'pointer';
            DOM.pillar4.textContent = 'NOTIFY'; DOM.pillar4.className = 'lcars-bar lcars-bar-standard bg-blue'; DOM.pillar4.style.cursor = 'pointer';
            DOM.pillar5.style.display = 'none';

            updateFastingTelemetryUI();
        } else {
            DOM.scannerView.classList.remove('hidden');
            updateDynamicPillars();
        }
    }

    // Event Listeners
    DOM.settingsBtn.addEventListener('click', () => DOM.settingsModal.classList.remove('hidden'));
    DOM.closeSettingsBtn.addEventListener('click', () => DOM.settingsModal.classList.add('hidden'));
    DOM.saveSettingsBtn.addEventListener('click', () => {
        localStorage.setItem('ml_gemini_key', DOM.geminiKey.value.trim());
        localStorage.setItem('ml_github_pat', DOM.githubPat.value.trim());
        localStorage.setItem('ml_github_repo', DOM.githubRepo.value.trim());
        DOM.settingsModal.classList.add('hidden');
    });

    DOM.pillar1.addEventListener('click', () => {
        if (DOM.pillar1.textContent === 'GALLERY') DOM.galleryInput.click();
        if (DOM.pillar1.textContent === 'SCANNER') openView('scanner');
        if (DOM.pillar1.textContent === 'TIME') DOM.sportTime.focus();
        if (DOM.pillar1.textContent === 'PROMPT') DOM.omniInput.focus();
    });
    DOM.pillar2.addEventListener('click', () => {
        if (DOM.pillar2.textContent === 'SENSOR') DOM.cameraInput.click();
        if (DOM.pillar2.textContent === 'TRICORDER') openView('tricorder');
        if (DOM.pillar2.textContent === 'ACTIVITY') DOM.sportSelect.focus();
        if (DOM.pillar2.textContent === 'QUERY') DOM.omniBtn.click();
    });
    DOM.pillar3.addEventListener('click', () => {
        if (DOM.pillar3.textContent === 'ANALYZE') DOM.analyzeBtn.click();
        if (DOM.pillar3.textContent === 'TRANSMIT') DOM.omniBtn.click();
        if (DOM.pillar3.textContent === 'CONTEXT') DOM.sportContext.focus();
        if (DOM.pillar3.textContent === 'ACTIVITY') {
            if (!DOM.sportsView.classList.contains('hidden')) DOM.sportSelect.focus();
            else openView('sports');
        }
        if (DOM.pillar3.textContent === 'CLEAR' && !DOM.databankView.classList.contains('hidden')) {
            DOM.omniClearBtn.click();
        }
    });
    DOM.pillar4.addEventListener('click', () => {
        if (DOM.pillar4.textContent === 'COMMIT' && !DOM.resultsCard.classList.contains('hidden')) DOM.commitBtn.click();
        if (DOM.pillar4.textContent === 'CLEAR') { DOM.omniInput.value = ''; DOM.omniResponse.classList.add('hidden'); }
        if (DOM.pillar4.textContent === 'TRANSMIT' && !DOM.sportsView.classList.contains('hidden')) DOM.sportSubmitBtn.click();
    });
    DOM.pillar5.addEventListener('click', () => {
        if (DOM.pillar5.textContent === 'ABORT' && !DOM.resultsCard.classList.contains('hidden')) DOM.cancelBtn.click();
        if (DOM.pillar5.textContent === 'CONFIG') DOM.settingsModal.classList.remove('hidden');
        if (DOM.pillar5.textContent === 'SCANNER') openView('scanner');
        if (DOM.pillar5.textContent === 'CLEAR' && !DOM.sportsView.classList.contains('hidden')) { 
            DOM.sportContext.value = ''; 
            DOM.sportSelect.value = '';
            DOM.sportDynamicInputs.innerHTML = '';
            if (window.alignSportsPillars) window.alignSportsPillars();
        }
    });

    DOM.navBtn.addEventListener('click', () => {
        if (DOM.navBtn.textContent === 'TRICORDER') openView('tricorder');
        else openView('scanner');
    });

    DOM.databankNavBtn.addEventListener('click', () => {
        if (DOM.databankNavBtn.textContent === 'CHAT') openView('databank');
        else openView('scanner');
    });

    DOM.sportsNavBtn.addEventListener('click', () => {
        if (DOM.sportsNavBtn.textContent === 'ACTIVITY') {
            openView('sports');
            const now = new Date();
            now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
            DOM.sportTime.value = now.toISOString().slice(0, 16);
        } else {
            openView('scanner');
        }
    });

    if (DOM.fastNavBtn) {
        DOM.fastNavBtn.addEventListener('click', () => {
            if (DOM.fastNavBtn.textContent === 'FAST') openView('fast');
            else openView('scanner');
        });
    }

    if (DOM.fastSaveBtn) {
        DOM.fastSaveBtn.addEventListener('click', async () => {
            const startVal = DOM.fastStartInput.value || '13:00';
            const endVal = DOM.fastEndInput.value || '20:00';
            localStorage.setItem('ml_fast_start', startVal);
            localStorage.setItem('ml_fast_end', endVal);
            if (DOM.fastNtfyTopic) localStorage.setItem('ml_fast_ntfy_topic', DOM.fastNtfyTopic.value.trim());

            if (/Android/i.test(navigator.userAgent)) {
                const syncUrl = `oledhub://fasting?start=${encodeURIComponent(startVal)}&end=${encodeURIComponent(endVal)}&enabled=1`;
                window.location.href = syncUrl;
            } else {
                alert(`FASTING WINDOW CONFIG SAVED: ${startVal} TO ${endVal}`);
            }
            updateFastingTelemetryUI();
        });
    }

    if (DOM.fastNotifyBtn) {
        DOM.fastNotifyBtn.addEventListener('click', async () => {
            if (!('Notification' in window)) {
                alert("Browser notifications are not supported in this browser.\n\nNote for iOS (iPhone/iPad): You must tap Share -> 'Add to Home Screen' and launch the app from your home screen to use notifications.");
                return;
            }
            try {
                let perm = Notification.permission;
                if (perm !== 'granted') {
                    if (typeof Notification.requestPermission === 'function') {
                        perm = await new Promise(resolve => {
                            const res = Notification.requestPermission(resolve);
                            if (res && res.then) res.then(resolve);
                        });
                    }
                }
                updateNotificationStatusUI();
                if (perm === 'granted') {
                    if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
                        const sw = await navigator.serviceWorker.ready;
                        sw.showNotification("MacroLens LCARS", {
                            body: "Notifications enabled! You will receive daily eating window summaries and logging reminders.",
                            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🖖</text></svg>'
                        });
                    } else {
                        new Notification("MacroLens LCARS", {
                            body: "Notifications enabled! You will receive daily eating window summaries and logging reminders.",
                            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🖖</text></svg>'
                        });
                    }
                } else if (perm === 'denied') {
                    alert("Notification permission was denied. Please enable notifications for this app in your device/browser settings.");
                }
            } catch (err) {
                alert("Notification setup error: " + err.message);
            }
        });
    }

    if (DOM.fastTestNotifyBtn) {
        DOM.fastTestNotifyBtn.addEventListener('click', async () => {
            const originalText = DOM.fastTestNotifyBtn.textContent;
            DOM.fastTestNotifyBtn.textContent = 'GENERATING...';
            DOM.fastTestNotifyBtn.disabled = true;

            const startVal = localStorage.getItem('ml_fast_start') || '13:00';
            const endVal = localStorage.getItem('ml_fast_end') || '20:00';

            try {
                const summary = await generateAiSummary('test');

                let localOk = false;
                if ('Notification' in window && Notification.permission === 'granted') {
                    try {
                        if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
                            const sw = await navigator.serviceWorker.ready;
                            await sw.showNotification("MacroLens Status Update 🔔", {
                                body: summary.text,
                                icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🖖</text></svg>"
                            });
                        } else {
                            new Notification("MacroLens Status Update 🔔", {
                                body: summary.text
                            });
                        }
                        localOk = true;
                    } catch (e) {
                        console.error("Local test notification failed:", e);
                    }
                }

                alert(`STATUS UPDATE PUSHED!\n\n"${summary.text}"\n\n• Local Notification: ${localOk ? 'SUCCESS' : 'NOT GRANTED'}\n• Daily Recurring Alarms: OLED Hub (${startVal}–${endVal})`);
            } catch (err) {
                alert("Test Push Error: " + err.message);
            } finally {
                DOM.fastTestNotifyBtn.textContent = originalText;
                DOM.fastTestNotifyBtn.disabled = false;
            }
        });
    }

    DOM.sportSelect.addEventListener('change', (e) => {
        const sport = e.target.value;
        const container = DOM.sportDynamicInputs;
        container.innerHTML = '';
        
        const createInput = (label, id, type='number', placeholder='') => `
            <div style="display: flex; gap: 10px; align-items: center;">
                <label style="color: var(--lcars-peach); font-size: 14px; min-width: 100px;">${label}:</label>
                <input type="${type}" id="${id}" placeholder="${placeholder}" style="flex-grow: 1; padding: 8px; background: #000; color: var(--lcars-peach); border: 1px solid var(--lcars-peach); border-radius: 5px; font-family: 'Oswald', sans-serif; font-size: 14px;">
            </div>
        `;
        
        const createSelect = (label, id, options) => `
            <div style="display: flex; gap: 10px; align-items: center;">
                <label style="color: var(--lcars-peach); font-size: 14px; min-width: 100px;">${label}:</label>
                <select id="${id}" style="flex-grow: 1; padding: 8px; background: #000; color: var(--lcars-peach); border: 1px solid var(--lcars-peach); border-radius: 5px; font-family: 'Oswald', sans-serif; font-size: 14px;">
                    ${options.map(o => `<option value="${o}">${o}</option>`).join('')}
                </select>
            </div>
        `;

        const createLift = (label, idPrefix, defKg='', defSets='', defReps='') => `
            <div style="display: flex; flex-direction: column; gap: 5px; margin-bottom: 15px; border-bottom: 1px dashed #30363d; padding-bottom: 10px;">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                    <label style="color: var(--lcars-peach); font-size: 14px;">${label.toUpperCase()}</label>
                    <input type="checkbox" id="${idPrefix}-done" data-type="lift-toggle" style="width: 18px; height: 18px; margin: 0; accent-color: var(--lcars-cyan); cursor: pointer;">
                </div>
                <div style="display: flex; gap: 10px;">
                    <input type="number" id="${idPrefix}-kg" placeholder="KILOS" value="${defKg}" style="width: 35%; padding: 8px; background: #0d1117; color: var(--lcars-peach); border: 1px solid var(--lcars-cyan); border-radius: 5px; font-family: 'Oswald', sans-serif; font-size: 12px;">
                    <input type="number" id="${idPrefix}-sets" placeholder="SETS" value="${defSets}" style="width: 30%; padding: 8px; background: #0d1117; color: var(--lcars-peach); border: 1px solid var(--lcars-cyan); border-radius: 5px; font-family: 'Oswald', sans-serif; font-size: 12px;">
                    <input type="number" id="${idPrefix}-reps" placeholder="REPS" value="${defReps}" style="width: 30%; padding: 8px; background: #0d1117; color: var(--lcars-peach); border: 1px solid var(--lcars-cyan); border-radius: 5px; font-family: 'Oswald', sans-serif; font-size: 12px;">
                </div>
            </div>
        `;

        if (sport === 'pilates') {
            container.innerHTML = createInput('DURATION (min)', 's-time', 'number', '50') +
                                  createInput('CALORIES (optional)', 's-cal');
        } else if (sport === 'running') {
            container.innerHTML = createSelect('TYPE', 's-subtype', ['4x4 Interval', 'Long Run', 'Tempo', 'Recovery']) + 
                                  createInput('DURATION (min)', 's-time') + 
                                  createInput('DISTANCE (km)', 's-dist', 'number') +
                                  createInput('CALORIES (optional)', 's-cal');
        } else if (sport === 'gym') {
            container.innerHTML = createSelect('BACK BASELINE (20m stretches/lifting)', 's-gym-back', ['YES', 'NO']) + 
                                  createSelect('LEG STRETCHES (10m pre-run)', 's-gym-leg', ['YES', 'NO']) + 
                                  '<div style="margin-top: 15px;"></div>' +
                                  createLift('Shrugs', 's-gym-shrugs', '22', '4', '8') +
                                  createLift('Shoulder Lifts', 's-gym-shoulder', '5', '4', '8') +
                                  createLift('Biceps Curls', 's-gym-biceps', '17', '4', '8') +
                                  createLift('Lat Pulldowns', 's-gym-lat', '30', '4', '8') +
                                  createLift('Triceps Pulldowns', 's-gym-triceps', '30', '4', '8') +
                                  createLift('Bench Presses (Dumbbells)', 's-gym-bench', '50', '4', '8') +
                                  createLift('Pec Flys', 's-gym-pecs', '50', '4', '8') +
                                  createLift('Deadlifts', 's-gym-deadlifts', '60', '3', '6') +
                                  createLift('Squats', 's-gym-squats', '70', '3', '6');
        } else if (sport === 'cycling') {
            container.innerHTML = createSelect('TYPE', 's-subtype', ['Road', 'Mountain', 'Stationary']) +
                                  createInput('DURATION (min)', 's-time') + 
                                  createInput('DISTANCE (km)', 's-dist', 'number') + 
                                  createInput('ELEVATION (m)', 's-elev', 'number') +
                                  createInput('CALORIES (optional)', 's-cal');
        } else if (sport === 'swim') {
            container.innerHTML = createInput('DURATION (min)', 's-time') + 
                                  createInput('LAPS', 's-laps', 'number') +
                                  createInput('CALORIES (optional)', 's-cal');
        } else if (sport === 'cc_ski') {
            container.innerHTML = createInput('DISTANCE (km)', 's-dist', 'number') +
                                  createInput('CALORIES (optional)', 's-cal');
        } else if (sport === 'other') {
            container.innerHTML = createInput('ACTIVITY DETAILS', 's-other-details', 'text') +
                                  createInput('DURATION (min)', 's-time', 'number');
        }
        
        if (window.alignSportsPillars) {
            setTimeout(window.alignSportsPillars, 50);
        }
    });

    DOM.sportClearBtn = document.getElementById('sport-clear-btn');
    DOM.sportClearBtn.addEventListener('click', () => {
        DOM.sportContext.value = ''; 
        DOM.sportSelect.value = '';
        DOM.sportDynamicInputs.innerHTML = '';
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        DOM.sportTime.value = now.toISOString().slice(0, 16);
        if (window.alignSportsPillars) window.alignSportsPillars();
    });

    DOM.sportSubmitBtn.addEventListener('click', async () => {
        if (!DOM.sportSelect.value || !DOM.sportTime.value) {
            alert("ACTIVITY AND LOCAL TIME REQUIRED.");
            return;
        }
        
        DOM.loader.classList.remove('hidden'); 
        DOM.loaderText.textContent = "TRANSMITTING TELEMETRY...";
        
        const payloadData = {
            sport: DOM.sportSelect.value,
            local_time: DOM.sportTime.value,
            context: DOM.sportContext.value.trim()
        };
        
        // Harvest dynamic fields mapped universally
        const dynamicElements = DOM.sportDynamicInputs.querySelectorAll('input, select');
        
        const uncheckedPrefixes = Array.from(DOM.sportDynamicInputs.querySelectorAll('input[data-type="lift-toggle"]:not(:checked)'))
            .map(cb => cb.id.replace('-done', ''));

        dynamicElements.forEach(el => {
            if (el.id && el.id.startsWith('s-')) {
                if (el.type === 'checkbox') return;
                if (uncheckedPrefixes.some(prefix => el.id.startsWith(prefix))) return;
                
                if (el.value) {
                    payloadData[el.id.replace('s-', '')] = el.value;
                }
            }
        });

        const pat = localStorage.getItem('ml_github_pat'), repo = localStorage.getItem('ml_github_repo'), geminiKey = localStorage.getItem('ml_gemini_key');
        if (!pat || !repo || !geminiKey) { 
            alert("CONFIG/KEYS MISSING."); 
            DOM.loader.classList.add('hidden'); 
            return; 
        }
        
        const payload = { 
            event_type: "sport_log_update", 
            client_payload: { 
                timestamp: new Date().toISOString(),
                gemini_key: geminiKey,
                sport_data: payloadData
            } 
        };
        
        try {
            const response = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
                method: 'POST', headers: { 'Accept': 'application/vnd.github.v3+json', 'Authorization': `token ${pat}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
            });
            if (!response.ok) throw new Error("GitHub dispatch failed.");
            alert("ACTIVITY TRANSMITTED TO GITHUB!"); 
            DOM.sportContext.value = '';
        } catch (e) { 
            alert(e.message); 
        } finally { 
            DOM.loader.classList.add('hidden'); 
        }
    });

    DOM.btnFlash.addEventListener('click', () => {
        selectedModel = 'gemini-2.5-flash';
        DOM.btnFlash.classList.add('active');
        DOM.btnPro.classList.remove('active');
    });

    DOM.btnPro.addEventListener('click', () => {
        selectedModel = 'gemini-2.5-pro';
        DOM.btnPro.classList.add('active');
        DOM.btnFlash.classList.remove('active');
    });

    DOM.contextInput.addEventListener('input', updateDynamicPillars);
    async function fetchSportsTable() {
        try {
            const cacheBuster = Date.now();
            const res = await fetch(`https://raw.githubusercontent.com/dkaszas/withings-display/refs/heads/main/sports_table.html?v=${cacheBuster}`);
            if (res.ok) {
                const text = await res.text();
                const container = document.getElementById('sports-table-container');
                if (container) container.innerHTML = text;
            }
        } catch (e) { console.error("Failed to fetch sports HTML: ", e); }
    }

    async function fetchDiagnostics() {
        const diagFooter = document.getElementById('diagnostic-footer');
        if (!diagFooter) return;
        
        try {
            const cacheBuster = Date.now();
            let res = await fetch(`../diagnostics.json?v=${cacheBuster}`, { cache: 'no-store' });
            if (!res.ok) {
                res = await fetch(`https://raw.githubusercontent.com/dkaszas/withings-display/refs/heads/main/diagnostics.json?v=${cacheBuster}`, { cache: 'no-store' });
            }
            if (!res.ok) throw new Error('Fetch failed');
            const data = await res.json();
            
            const formatTime = (ts) => {
                if (!ts) return "OFFLINE";
                const d = new Date(ts);
                const h = String(d.getHours()).padStart(2, '0');
                const m = String(d.getMinutes()).padStart(2, '0');
                const mn = String(d.getMonth() + 1).padStart(2, '0');
                const dy = String(d.getDate()).padStart(2, '0');
                return `${dy}/${mn} ${h}${m}`;
            };

            const scoresLabel = data.last_scores_source === 'phone_vscreen' ? 'PHONE VSCREEN SCORES' : 'WITHINGS SCORES SYNC';
            const hrvObj = data.vitals && data.vitals.hrv;
            const hrvRow = hrvObj && hrvObj.ms != null ? `
                <div class="diag-row">
                    <span class="diag-label">HRV (LAST NIGHT)</span>
                    <span class="diag-val">${hrvObj.ms} ms${hrvObj.base_ms != null ? ` (base ${hrvObj.base_ms})` : ''}</span>
                </div>` : '';

            diagFooter.innerHTML = `
                <div class="diag-row">
                    <span class="diag-label">WITHINGS SENSORS</span>
                    <span class="diag-val">${formatTime(data.last_withings)}</span>
                </div>
                ${hrvRow}
                <div class="diag-row">
                    <span class="diag-label">NUTRITION LOG</span>
                    <span class="diag-val">${formatTime(data.last_nutrition)}</span>
                </div>
                <div class="diag-row">
                    <span class="diag-label">${scoresLabel}</span>
                    <span class="diag-val" style="${data.tasker_stale ? 'color: var(--lcars-red);' : ''}">${formatTime(data.last_tasker)}</span>
                </div>
            `;
            diagFooter.classList.remove('hidden');
        } catch (e) {
            console.error("Failed to load diagnostics", e);
            diagFooter.innerHTML = `<div class="diag-row"><span class="diag-label">SYSTEM_STATUS</span><span class="diag-val" style="color: var(--lcars-red)">OFFLINE</span></div>`;
            diagFooter.classList.remove('hidden');
        }
    }

    function processImageSelection(file) {
        if (!file) return;
        imageLastModified = file.lastModified ? new Date(file.lastModified).toISOString() : new Date().toISOString();
        const reader = new FileReader();
        reader.onload = (e) => {
            currentBase64Images.push(e.target.result.split(',')[1]);
            DOM.preview.src = e.target.result;
            DOM.preview.classList.remove('hidden');
            DOM.placeholder.style.display = 'none';
            DOM.badge.textContent = `IMG: ${currentBase64Images.length}/3`;
            if (currentBase64Images.length > 1) {
                DOM.badge.classList.remove('hidden');
            } else {
                DOM.badge.classList.add('hidden');
            }
            updateDynamicPillars();
        };
        reader.readAsDataURL(file);
    }

    DOM.cameraInput.addEventListener('change', (e) => processImageSelection(e.target.files[0]));
    DOM.galleryInput.addEventListener('change', (e) => processImageSelection(e.target.files[0]));

    DOM.cancelBtn.addEventListener('click', () => {
        currentBase64Images = [];
        DOM.preview.src = '';
        DOM.preview.classList.add('hidden');
        DOM.placeholder.style.display = 'flex';
        DOM.contextInput.value = '';
        DOM.resultsCard.classList.add('hidden');
        DOM.badge.classList.add('hidden');
        DOM.cameraInput.value = '';
        DOM.galleryInput.value = '';
        updateDynamicPillars();
    });

    async function queryGemini(model, promptText, base64ImagesArray, isJsonMode = true) {
        const apiKey = localStorage.getItem('ml_gemini_key');
        if (!apiKey) throw new Error("Gemini API Key missing.");

        const parts = [{ "text": promptText }];
        if (base64ImagesArray && base64ImagesArray.length > 0) {
            for (let b64 of base64ImagesArray) {
                parts.push({ "inlineData": { "mimeType": "image/jpeg", "data": b64 } });
            }
        }

        const payload = { "contents": [{ "parts": parts }] };
        if (isJsonMode) payload.generationConfig = { "responseMimeType": "application/json" };

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(`Gemini API Error (${model}): ${errData.error?.message || response.statusText}`);
        }
        return await response.json();
    }

    async function analyzeMeal() {
        DOM.loader.classList.remove('hidden');
        DOM.loaderText.textContent = "ESTABLISHING SECURE UPLINK...";
        const contextStr = DOM.contextInput.value.trim() ? `\nUser Context: ${DOM.contextInput.value.trim()}` : '';
        const hasImages = currentBase64Images && currentBase64Images.length > 0;
        const promptText = hasImages
            ? `Identify food items and estimate macros. If you see something half eaten or empty, assume it has been fully eaten. If you see a drink next to the meal, assume it was a full sized drink that I drank.${contextStr}\nReturn ONLY JSON: {"calories": int, "protein": int, "carbs": int, "fat": int, "food_items": "string", "confidence": "string"}.`
            : `Estimate macros from description: ${contextStr}\nReturn ONLY JSON: {"calories": int, "protein": int, "carbs": int, "fat": int, "food_items": "string", "confidence": "string"}.`;

        try {
            let resultData;
            const primaryModel = selectedModel;
            const fallbackModel = (primaryModel === 'gemini-2.5-flash') ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
            try {
                DOM.loaderText.textContent = `QUERYING ${primaryModel.toUpperCase()}...`;
                resultData = await queryGemini(primaryModel, promptText, currentBase64Images, true);
            } catch (e) {
                console.warn(`${primaryModel} failed, falling back...`, e);
                DOM.loaderText.textContent = "FALLBACK UPLINK...";
                resultData = await queryGemini(fallbackModel, promptText, currentBase64Images, true);
            }
            const jsonText = resultData.candidates[0].content.parts[0].text;
            currentMacros = JSON.parse(jsonText);
            currentMacros.timestamp = new Date().toISOString();
            currentMacros.image_timestamp = imageLastModified || currentMacros.timestamp;
            DOM.resConfidence.textContent = `Confidence: ${currentMacros.confidence}`;
            DOM.resFoodItems.textContent = currentMacros.food_items;
            DOM.resCals.textContent = currentMacros.calories;
            DOM.resPro.textContent = currentMacros.protein;
            DOM.resCarb.textContent = currentMacros.carbs;
            DOM.resFat.textContent = currentMacros.fat;
            DOM.resultsCard.classList.remove('hidden');
            updateDynamicPillars();
        } catch (e) { alert(e.message); } finally { DOM.loader.classList.add('hidden'); }
    }

    DOM.analyzeBtn.addEventListener('click', analyzeMeal);

    DOM.commitBtn.addEventListener('click', async () => {
        DOM.loader.classList.remove('hidden'); DOM.loaderText.textContent = "TRANSMITTING TELEMETRY...";
        const pat = localStorage.getItem('ml_github_pat'), repo = localStorage.getItem('ml_github_repo');
        if (!pat || !repo) { alert("GitHub configuration missing."); DOM.loader.classList.add('hidden'); return; }
        const payload = { event_type: "food_log_update", client_payload: { timestamp: new Date().toISOString(), ...currentMacros } };
        try {
            const response = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
                method: 'POST', headers: { 'Accept': 'application/vnd.github.v3+json', 'Authorization': `token ${pat}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
            });
            if (!response.ok) throw new Error("GitHub dispatch failed.");
            alert("Saved to Dashboard!"); DOM.cancelBtn.click();
        } catch (e) { alert(e.message); } finally { DOM.loader.classList.add('hidden'); }
    });

    DOM.omniClearBtn.addEventListener('click', () => {
        DOM.omniInput.value = '';
        DOM.omniResponse.classList.add('hidden');
        DOM.omniResponse.innerHTML = '';
        DOM.pillar4.style.display = 'none';
        if (window.alignDatabankPillars) setTimeout(window.alignDatabankPillars, 50);
    });

    DOM.omniBtn.addEventListener('click', async () => {
        const query = DOM.omniInput.value.trim();
        if (!query) return;
        
        DOM.omniResponse.innerHTML = '';
        DOM.omniResponse.classList.add('hidden');
        DOM.pillar4.style.display = 'none';
        DOM.loader.classList.remove('hidden'); DOM.loaderText.textContent = "SYNCHRONIZING...";
        try {
            const databank = await fetchDatabank();
            const promptText = `Analyze records: ${databank}\n\nCRITICAL INSTRUCTION: If the USER QUERY explicitly contains new health metrics (like HRV, Sleep Score, Health Score, Vitalite) that they want to explicitly log, you MUST:
1. Thoroughly verify if today's date already contains these genuinely new/fresh values in the METRICS database. If a fresh value explicitly exists for today, perfectly reply with a warning that it exists and IGNORE the upload.
2. If it is genuinely missing from today's active variables, reply confirming you will manually inject it, AND append this exact literal string to the very end of your response: __LOG_METRIC_PAYLOAD__ followed securely by the minified valid JSON of the explicitly detected metrics. Example:
Yes Captain, logging it now. __LOG_METRIC_PAYLOAD__{"hrv": 35, "vitalite": 66}

USER QUERY: ${query}`;
            let resultData = await queryGemini('gemini-2.5-flash', promptText, [], false);
            let aiResp = resultData.candidates[0].content.parts[0].text;
            
            // Check for payload extraction
            const payloadMatch = aiResp.match(/__LOG_METRIC_PAYLOAD__\s*({.*})/);
            if (payloadMatch) {
                try {
                    const metricsJSON = JSON.parse(payloadMatch[1]);
                    aiResp = aiResp.replace(payloadMatch[0], "").trim();
                    
                    const pat = localStorage.getItem('ml_github_pat'), repo = localStorage.getItem('ml_github_repo');
                    const payload = { 
                        event_type: "withings_manual_injection", 
                        client_payload: { 
                            timestamp: new Date().toISOString(), 
                            metrics: metricsJSON 
                        } 
                    };
                    await fetch(`https://api.github.com/repos/dkaszas/withings/dispatches`, {
                        method: 'POST', headers: { 'Accept': 'application/vnd.github.v3+json', 'Authorization': `token ${pat}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
                    });
                } catch(e) { console.error("Interception parsing failed", e); }
            }
            
            aiResp = aiResp.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/\*(.*?)\*/g, '<i>$1</i>');
            DOM.omniResponse.classList.remove('hidden'); DOM.omniResponse.innerHTML = aiResp; DOM.omniInput.value = '';
            DOM.pillar4.style.display = '';
            if (window.alignDatabankPillars) setTimeout(window.alignDatabankPillars, 50);
        } catch (e) { alert(e.message); } finally { DOM.loader.classList.add('hidden'); }
    });

    function updateNotificationStatusUI() {
        if (!DOM.fastNotifyStatus) return;
        if (!('Notification' in window)) {
            DOM.fastNotifyStatus.textContent = 'STATUS: NOT SUPPORTED';
            if (DOM.fastNotifyBtn) DOM.fastNotifyBtn.style.display = 'none';
        } else if (Notification.permission === 'granted') {
            DOM.fastNotifyStatus.textContent = 'STATUS: ACTIVE';
            DOM.fastNotifyStatus.style.color = 'var(--lcars-emerald)';
            if (DOM.fastNotifyBtn) {
                DOM.fastNotifyBtn.textContent = 'ACTIVE';
                DOM.fastNotifyBtn.className = 'lcars-btn bg-emerald';
            }
        } else {
            DOM.fastNotifyStatus.textContent = 'STATUS: INACTIVE';
            DOM.fastNotifyStatus.style.color = '#c9d1d9';
            if (DOM.fastNotifyBtn) {
                DOM.fastNotifyBtn.textContent = 'ENABLE';
                DOM.fastNotifyBtn.className = 'lcars-btn bg-blue';
            }
        }
    }

    async function updateFastingTelemetryUI() {
        if (!DOM.fastTelemetryStatus) return;
        DOM.fastTelemetryStatus.innerHTML = 'Analyzing today\'s meal timestamps...';
        
        const targetStart = localStorage.getItem('ml_fast_start') || '13:00';
        const targetEnd = localStorage.getItem('ml_fast_end') || '20:00';
        const todayStr = new Date().toISOString().slice(0, 10);
        
        try {
            const databank = await fetchDatabank();
            let todayMeals = [];
            if (databank) {
                const nutSection = databank.split('METRICS:')[0] || '';
                const lines = nutSection.split('\n').filter(l => l.trim().startsWith('{'));
                lines.forEach(l => {
                    try {
                        const entry = JSON.parse(l);
                        const entryDate = (entry.image_timestamp || entry.timestamp || '').slice(0, 10);
                        if (entryDate === todayStr) todayMeals.push(entry);
                    } catch (e) {}
                });
            }
            
            if (todayMeals.length > 0) {
                let totalCals = 0, totalPro = 0, totalCarb = 0, totalFat = 0;
                let fastingCals = 0;
                let times = [];
                todayMeals.forEach(m => {
                    totalCals += Number(m.calories || 0);
                    totalPro += Number(m.protein || 0);
                    totalCarb += Number(m.carbs || 0);
                    totalFat += Number(m.fat || 0);
                    
                    const ts = new Date(m.image_timestamp || m.timestamp);
                    if (!isNaN(ts)) {
                        times.push(ts);
                        const hhmm = `${String(ts.getHours()).padStart(2,'0')}:${String(ts.getMinutes()).padStart(2,'0')}`;
                        let isFasting = false;
                        if (targetStart < targetEnd) {
                            isFasting = (hhmm >= targetEnd || hhmm < targetStart);
                        } else {
                            isFasting = (hhmm >= targetEnd && hhmm < targetStart);
                        }
                        if (isFasting) {
                            fastingCals += Number(m.calories || 0);
                        }
                    }
                });
                
                times.sort((a,b) => a - b);
                const firstTime = times[0];
                const lastTime = times[times.length - 1];
                const winHours = ((lastTime - firstTime) / 3600000).toFixed(1);
                const fmtT = d => `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
                
                DOM.fastTelemetryStatus.innerHTML = `
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span>TARGET WINDOW:</span> <span style="color:var(--lcars-emerald)">${targetStart} - ${targetEnd}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span>ACTUAL WINDOW:</span> <span style="color:var(--lcars-cyan)">${fmtT(firstTime)} - ${fmtT(lastTime)} (${winHours}h)</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span>TOTAL CALORIES:</span> <span style="color:var(--lcars-gold)">${Math.round(totalCals)} kcal</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span>FASTING CALORIES:</span> ${
                            fastingCals === 0
                                ? '<span style="color:var(--lcars-emerald); font-weight:bold;">0 kcal (Clean Fast! 🌟)</span>'
                                : `<span style="color:var(--lcars-red); font-weight:bold;">${Math.round(fastingCals)} kcal ⚠️</span>`
                        }
                    </div>
                    <div style="display:flex; justify-content:space-between;">
                        <span>MACRO BREAKDOWN:</span> <span>P: ${Math.round(totalPro)}g | C: ${Math.round(totalCarb)}g | F: ${Math.round(totalFat)}g</span>
                    </div>
                `;
            } else {
                DOM.fastTelemetryStatus.innerHTML = `
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span>TARGET WINDOW:</span> <span style="color:var(--lcars-emerald)">${targetStart} - ${targetEnd}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <span>FASTING CALORIES:</span> <span style="color:var(--lcars-emerald); font-weight:bold;">0 kcal (Clean Fast! 🌟)</span>
                    </div>
                    <div style="color: var(--lcars-peach); margin-top:5px;">NO MEALS LOGGED TODAY YET.</div>
                `;
            }
        } catch (e) {
            DOM.fastTelemetryStatus.innerHTML = `<div style="color:var(--lcars-red)">FAILED TO LOAD FASTING TELEMETRY</div>`;
        }
    }

    async function generateAiSummary(mode) {
        const rawData = await fetchDatabank();
        const todayStr = new Date().toISOString().slice(0, 10);
        
        let totalCals = 0, totalPro = 0, totalCarb = 0, totalFat = 0;
        let foodItems = [];
        let activities = [];
        let vitalsList = [];

        if (rawData) {
            // Parse Nutrition
            const nutMatch = rawData.match(/NUTRITION:\n([\s\S]*?)(?=\n\nMETRICS:|$)/);
            if (nutMatch && nutMatch[1]) {
                nutMatch[1].split('\n').forEach(line => {
                    if (!line.trim() || !line.trim().startsWith('{')) return;
                    try {
                        const item = JSON.parse(line);
                        const itemDate = (item.image_timestamp || item.timestamp || '').slice(0, 10);
                        if (itemDate === todayStr) {
                            totalCals += Number(item.calories || 0);
                            totalPro += Number(item.protein || 0);
                            totalCarb += Number(item.carbs || 0);
                            totalFat += Number(item.fat || 0);
                            if (item.food_items) foodItems.push(item.food_items);
                        }
                    } catch(e){}
                });
            }

            // Parse Sports
            const sportsMatch = rawData.match(/SPORTS:\n([\s\S]*?)$/);
            if (sportsMatch && sportsMatch[1]) {
                sportsMatch[1].split('\n').forEach(line => {
                    if (line.includes(todayStr)) {
                        const parts = line.split(',');
                        if (parts.length >= 3) {
                            activities.push(`${parts[1]} (${parts[2]} min)`);
                        } else {
                            activities.push(line.trim());
                        }
                    }
                });
            }

            // Parse Metrics
            const metricsMatch = rawData.match(/METRICS:\n([\s\S]*?)(?=\n\nVITALS:|$)/);
            if (metricsMatch && metricsMatch[1]) {
                const lines = metricsMatch[1].trim().split('\n').filter(l => l.trim().startsWith('{'));
                if (lines.length > 0) {
                    try {
                        const latest = JSON.parse(lines[lines.length - 1]);
                        if (latest.hrv) vitalsList.push(`HRV: ${latest.hrv}ms`);
                        if (latest.sleep_score) vitalsList.push(`Sleep Score: ${latest.sleep_score}`);
                        if (latest.activity_score) vitalsList.push(`Activity Score: ${latest.activity_score}`);
                        if (latest.body_score) vitalsList.push(`Body Score: ${latest.body_score}`);
                    } catch(e){}
                }
            }

            // Parse Vitals CSV
            const vitalsMatch = rawData.match(/VITALS:\n([\s\S]*?)(?=\n\nSPORTS:|$)/);
            if (vitalsMatch && vitalsMatch[1]) {
                const csvLines = vitalsMatch[1].trim().split('\n');
                if (csvLines.length > 1) {
                    const lastLine = csvLines[csvLines.length - 1];
                    const cols = csvLines[0].split(',');
                    const vals = lastLine.split(',');
                    cols.forEach((c, idx) => {
                        const cLower = c.toLowerCase();
                        if (cLower.includes('heart') || cLower.includes('bpm') || cLower.includes('spo2') || cLower.includes('temp')) {
                            if (vals[idx] && vals[idx] !== '0' && vals[idx] !== '') {
                                vitalsList.push(`${c}: ${vals[idx]}`);
                            }
                        }
                    });
                }
            }
        }

        const vitalsStr = vitalsList.length > 0 ? vitalsList.join(', ') : 'Vitals nominal';
        const foodStr = `Calories: ${Math.round(totalCals)} kcal (P:${Math.round(totalPro)}g C:${Math.round(totalCarb)}g F:${Math.round(totalFat)}g). Items: ${foodItems.length > 0 ? foodItems.join(', ') : 'None logged'}`;
        const activityStr = activities.length > 0 ? activities.join('; ') : 'No workouts registered';

        const startStr = localStorage.getItem('ml_fast_start') || '13:00';
        const endStr = localStorage.getItem('ml_fast_end') || '20:00';
        const now = new Date();
        const curHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const isEatingWindow = (curHHMM >= startStr && curHHMM < endStr);
        const stageStr = isEatingWindow ? `EATING WINDOW (${startStr} - ${endStr})` : `FASTING WINDOW (${endStr} - ${startStr})`;

        let prompt = '';
        if (mode === 'start_fast') {
            prompt = `You are an LCARS Health Assistant. Write a concise 2-sentence notification (max 220 chars) for the END OF EATING WINDOW / START OF FAST.
Data summary:
- Food Eaten Today: ${foodStr}
- Workouts/Activities: ${activityStr}
- Health Metrics/Vitals: ${vitalsStr}
Provide a brief overview of today's food, workouts, and health metrics. Keep it concise, clean, no quotes.`;
        } else if (mode === 'end_fast') {
            prompt = `You are an LCARS Health Assistant. Write a concise 2-sentence notification (max 220 chars) for the END OF FAST / START OF EATING WINDOW.
Data summary:
- Vitals/Health Metrics: ${vitalsStr}
- Calories & Macros Consumed: ${foodStr}
Summarize how daily vital signs are doing and state how many calories were consumed so far. Keep it concise, clean, no quotes.`;
        } else {
            prompt = `You are an LCARS Health Assistant. Write a concise status update notification (max 220 chars).
- Current Stage: ${stageStr} (Time: ${curHHMM})
- Calories & Macros: ${foodStr}
- Workouts Registered: ${activityStr}
- Vitals: ${vitalsStr}
State current stage, calories & macros consumed, and registered workouts. Keep it punchy, clean, no quotes.`;
        }

        let aiText = '';
        try {
            const apiKey = localStorage.getItem('ml_gemini_key') || (DOM.geminiKey ? DOM.geminiKey.value.trim() : '');
            if (!apiKey) throw new Error("Gemini Key missing");
            const primaryModel = selectedModel || 'gemini-2.5-flash';
            const res = await queryGemini(primaryModel, prompt, [], false);
            aiText = res.candidates[0].content.parts[0].text.trim().replace(/^["']|["']$/g, '');
        } catch(e) {
            console.warn("Gemini notification prompt failed, using fallback:", e);
            if (mode === 'start_fast') {
                aiText = `Fast Started (${endStr}). Today's Summary: ${Math.round(totalCals)} kcal (P:${Math.round(totalPro)}g C:${Math.round(totalCarb)}g F:${Math.round(totalFat)}g). Workouts: ${activityStr}. Vitals: ${vitalsStr}.`;
            } else if (mode === 'end_fast') {
                aiText = `Eating Window Open (${startStr}-${endStr}). Vitals: ${vitalsStr}. Consumed so far: ${Math.round(totalCals)} kcal (P:${Math.round(totalPro)}g C:${Math.round(totalCarb)}g F:${Math.round(totalFat)}g).`;
            } else {
                aiText = `Stage: ${stageStr}. Consumed: ${Math.round(totalCals)} kcal (P:${Math.round(totalPro)}g C:${Math.round(totalCarb)}g F:${Math.round(totalFat)}g). Workouts: ${activityStr}.`;
            }
        }

        return { stageStr, text: aiText };
    }

    async function scheduleNtfyCloudPush() {
        const topic = DOM.fastNtfyTopic ? DOM.fastNtfyTopic.value.trim() : (localStorage.getItem('ml_fast_ntfy_topic') || 'macrolens_kaszas');
        if (!topic) return;
        
        localStorage.setItem('ml_fast_ntfy_topic', topic);
        const targetStart = localStorage.getItem('ml_fast_start') || '13:00';
        const targetEnd = localStorage.getItem('ml_fast_end') || '20:00';
        
        function getTargetUnix(hhmm) {
            const [h, m] = hhmm.split(':').map(Number);
            const d = new Date();
            d.setHours(h, m, 0, 0);
            if (d < new Date()) d.setDate(d.getDate() + 1);
            return Math.floor(d.getTime() / 1000);
        }
        
        try {
            const endFastSummary = await generateAiSummary('end_fast');
            const startUnix = getTargetUnix(targetStart);
            await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
                method: 'POST',
                headers: {
                    'Title': 'Eating Window Opened',
                    'Priority': 'high',
                    'Click': 'https://dkaszas.github.io/withings-display/food-tracker/#fast',
                    'Tags': 'salad,clock1',
                    'Delay': `${startUnix}`
                },
                body: endFastSummary.text
            });
            
            const startFastSummary = await generateAiSummary('start_fast');
            const endUnix = getTargetUnix(targetEnd);
            await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
                method: 'POST',
                headers: {
                    'Title': 'Fasting Window Started',
                    'Priority': 'high',
                    'Click': 'https://dkaszas.github.io/withings-display/food-tracker/#fast',
                    'Tags': 'hourglass_flowing_sand,bell',
                    'Delay': `${endUnix}`
                },
                body: startFastSummary.text
            });
            
            console.log("ntfy.sh cloud push scheduled for topic:", topic);
        } catch (e) {
            console.error("ntfy.sh scheduling failed:", e);
        }
    }

    async function checkFastingNotificationSchedule() {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        
        const now = new Date();
        const curHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const targetStart = localStorage.getItem('ml_fast_start') || '13:00';
        const targetEnd = localStorage.getItem('ml_fast_end') || '20:00';
        const todayStr = now.toISOString().slice(0, 10);
        
        // Window Start Trigger (Eating Window Open)
        if (curHHMM === targetStart) {
            if (localStorage.getItem('ml_fast_start_notified_date') !== todayStr) {
                localStorage.setItem('ml_fast_start_notified_date', todayStr);
                const summary = await generateAiSummary('end_fast');
                if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
                    navigator.serviceWorker.ready.then(sw => {
                        sw.showNotification("Eating Window Opened 🥗", {
                            body: summary.text,
                            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🖖</text></svg>'
                        });
                    });
                } else {
                    new Notification("Eating Window Opened 🥗", {
                        body: summary.text,
                        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🖖</text></svg>'
                    });
                }
            }
        }

        // Window End Trigger (Fasting Window Started)
        if (curHHMM === targetEnd) {
            if (localStorage.getItem('ml_fast_notified_date') === todayStr) return;
            localStorage.setItem('ml_fast_notified_date', todayStr);
            
            const summary = await generateAiSummary('start_fast');
            if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
                const sw = await navigator.serviceWorker.ready;
                sw.showNotification("Fasting Window Started ⌛", {
                    body: summary.text,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🖖</text></svg>'
                });
            } else {
                new Notification("Fasting Window Started ⌛", {
                    body: summary.text,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🖖</text></svg>'
                });
            }
        }
    }

    async function fetchDatabank() {
        const pat = localStorage.getItem('ml_github_pat'), repo = localStorage.getItem('ml_github_repo');
        if (!pat || !repo) return null;
        const headers = { 'Accept': 'application/vnd.github.v3.raw', 'Authorization': `token ${pat}` };
        try {
            const [nut, hr, vit, spt] = await Promise.all([
                fetch(`https://api.github.com/repos/${repo}/contents/nutrition_log.jsonl`, { headers }),
                fetch(`https://api.github.com/repos/${repo}/contents/tasker_health_metrics.jsonl`, { headers }),
                fetch(`https://api.github.com/repos/${repo}/contents/health_data.csv`, { headers }),
                fetch(`https://api.github.com/repos/${repo}/contents/sports_log.csv`, { headers })
            ]);
            return `NUTRITION:\n${nut.ok ? await nut.text() : ''}\n\nMETRICS:\n${hr.ok ? await hr.text() : ''}\n\nVITALS:\n${vit.ok ? await vit.text() : ''}\n\nSPORTS:\n${spt.ok ? await spt.text() : ''}`;
        } catch { return null; }
    }

    init();

    DOM.contextInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            DOM.analyzeBtn.click();
        }
    });

    DOM.sportContext.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            DOM.sportSubmitBtn.click();
        }
    });

    DOM.omniInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            DOM.omniBtn.click();
        }
    });

    function setupMic(micBtnId, inputId, defaultColor, activeColor) {
        const micBtn = document.getElementById(micBtnId);
        const inputField = document.getElementById(inputId);
        if (!micBtn || !inputField) return;

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            micBtn.style.display = 'none';
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        let isListening = false;

        micBtn.addEventListener('click', () => {
            if (isListening) recognition.stop();
            else recognition.start();
        });

        recognition.onstart = () => {
            isListening = true;
            micBtn.style.color = activeColor;
            inputField.placeholder = "LISTENING OPENCANAL...";
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            if (inputField.value) inputField.value += ' ' + transcript;
            else inputField.value = transcript;
        };

        recognition.onend = () => {
            isListening = false;
            micBtn.style.color = defaultColor;
            if (inputField.id === 'omni-input') inputField.placeholder = "QUERY INTERACTIVE DATABANK...";
            else if (inputField.id === 'sport-context') inputField.placeholder = "FREEFORM CONTEXT (E.G. 'felt tired', 'pb on bench')";
            else inputField.placeholder = "OVERRIDE CONTEXT:";
        };

        recognition.onerror = () => {
            isListening = false;
            micBtn.style.color = defaultColor;
        };
    }

    setupMic('mic-context', 'context-input', 'var(--lcars-orange)', 'var(--lcars-red)');
    setupMic('mic-omni', 'omni-input', 'var(--lcars-dark-orange)', 'var(--lcars-red)');
    setupMic('mic-sport', 'sport-context', 'var(--lcars-gold)', 'var(--lcars-red)');

    const liveCameraBox = document.getElementById('live-camera-box');
    const liveCameraVideo = document.getElementById('live-camera-video');
    const liveCameraSnap = document.getElementById('live-camera-snap');
    const liveCameraClose = document.getElementById('live-camera-close');

    let liveCameraIdleTimer = null;

    function stopLiveCamera() {
        if (liveCameraIdleTimer) {
            clearTimeout(liveCameraIdleTimer);
            liveCameraIdleTimer = null;
        }
        if (currentStream) {
            currentStream.getTracks().forEach(t => t.stop());
            currentStream = null;
        }
        if (liveCameraVideo) liveCameraVideo.srcObject = null;
        if (liveCameraBox) liveCameraBox.classList.add('hidden');
        if (currentBase64Images.length === 0) {
            DOM.placeholder.style.display = 'flex';
        }
    }

    async function startLiveCamera() {
        if (document.hidden || !liveCameraBox || !liveCameraVideo || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            return;
        }
        try {
            stopLiveCamera();
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' } },
                audio: false
            });
            // Guard: if the user switched away while camera was initializing, release immediately
            if (document.hidden) {
                stream.getTracks().forEach(t => t.stop());
                return;
            }
            currentStream = stream;
            liveCameraVideo.srcObject = currentStream;
            DOM.placeholder.style.display = 'none';
            DOM.preview.classList.add('hidden');
            liveCameraBox.classList.remove('hidden');
            // Auto-release camera after 60s idle so hardware never stays hot
            liveCameraIdleTimer = setTimeout(stopLiveCamera, 60000);
        } catch (err) {
            console.warn('Live camera unavailable, falling back to manual selector:', err);
            stopLiveCamera();
        }
    }

    function captureLiveFrame() {
        if (!liveCameraVideo || !liveCameraVideo.videoWidth) return;
        const canvas = document.createElement('canvas');
        canvas.width = liveCameraVideo.videoWidth;
        canvas.height = liveCameraVideo.videoHeight;
        canvas.getContext('2d').drawImage(liveCameraVideo, 0, 0);
        canvas.toBlob((blob) => {
            stopLiveCamera();
            if (!blob) return;
            const file = new File([blob], `meal_${Date.now()}.jpg`, {
                type: 'image/jpeg',
                lastModified: Date.now()
            });
            processImageSelection(file);
        }, 'image/jpeg', 0.9);
    }

    if (liveCameraSnap) liveCameraSnap.addEventListener('click', captureLiveFrame);
    if (liveCameraVideo) liveCameraVideo.addEventListener('click', captureLiveFrame);
    if (liveCameraClose) liveCameraClose.addEventListener('click', stopLiveCamera);

    // Immediately release camera hardware whenever the tab/app loses foreground focus
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopLiveCamera();
    });
    window.addEventListener('pagehide', stopLiveCamera);
    window.addEventListener('beforeunload', stopLiveCamera);
    window.addEventListener('blur', stopLiveCamera);

    const handleHashRoute = () => {
        const params = new URLSearchParams(window.location.search);
        const queryAction = (params.get('action') || '').toLowerCase();
        const hash = window.location.hash.replace('#', '').toLowerCase();
        const route = queryAction || hash;
        if (route === 'camera') {
            // Strip ?action=camera & #camera immediately so background tabs / reloads never re-trigger camera
            window.history.replaceState(null, '', window.location.pathname + '#scanner');
            openView('scanner');
            if (!document.hidden) startLiveCamera();
        } else if (['scanner', 'tricorder', 'databank', 'sports', 'fast'].includes(route)) {
            stopLiveCamera();
            openView(route);
        } else {
            stopLiveCamera();
            openView('scanner');
        }
    };

    window.addEventListener('hashchange', handleHashRoute);
    handleHashRoute();
});

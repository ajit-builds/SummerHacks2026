document.addEventListener('DOMContentLoaded', () => {
    // --- Navigation Logic ---
    const navItems = document.querySelectorAll('.nav-item');
    const screens = document.querySelectorAll('.screen');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            screens.forEach(screen => {
                if (screen.id === targetId) {
                    screen.classList.add('active');
                } else {
                    screen.classList.remove('active');
                }
            });
        });
    });

    // --- State & Data ---
    const daysLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    let sampleData = [];
    for (let i = 0; i < 30; i++) {
        sampleData.push(Math.floor(Math.random() * 160) + 20); // 30 days of historical data
    }
    let dailyLimitMins = 120; // Default limit
    let currentAnalyticsPeriod = 'weekly';
    
    let currentChallenge = null;
    let wallet = {
        available: 100,
        locked: 0,
        deducted: 0
    };

    // --- UI Elements ---
    // Analytics
    const analyticsChart = document.getElementById('analytics-chart');
    const avgEl = document.getElementById('analytics-avg');
    const totalEl = document.getElementById('analytics-total');
    const limitEl = document.getElementById('analytics-limit');
    const exceededEl = document.getElementById('analytics-exceeded');

    // Dashboard
    const dashHours = document.querySelector('.time-display .hours');
    const dashMins = document.querySelector('.time-display .mins');
    const dashProgress = document.querySelector('.progress-circle .progress');

    // Wallet
    const wAvailable = document.getElementById('wallet-available');
    const wLocked = document.getElementById('wallet-locked');
    const wDeducted = document.getElementById('wallet-deducted');

    // Challenge Views
    const setupView = document.getElementById('challenge-setup');
    const activeView = document.getElementById('active-challenge');
    
    // Challenge Active Elements
    const heroEl = document.getElementById('challenge-status-hero');
    const titleEl = document.getElementById('challenge-status-title');
    const descEl = document.getElementById('challenge-status-desc');
    const statusEl = document.getElementById('display-status');
    const dayProgressEl = document.getElementById('display-day-progress');
    const progressFillEl = document.getElementById('display-progress-fill');
    
    // Buttons
    const startBtn = document.getElementById('start-challenge-btn');
    const cancelBtn = document.getElementById('cancel-challenge-btn');
    const simulateBtn = document.getElementById('simulate-day-btn');

    // --- Functions ---
    function updateDashboard(todayMins) {
        if (dashHours) dashHours.innerText = `${Math.floor(todayMins / 60)}h`;
        if (dashMins) dashMins.innerText = `${todayMins % 60}m`;
        
        const totalTimeEl = document.getElementById('dash-total-time');
        const opensEl = document.getElementById('dash-app-opens');
        if (totalTimeEl) totalTimeEl.innerText = `${Math.floor(todayMins / 60)}h ${todayMins % 60}m`;
        if (opensEl) opensEl.innerText = todayMins > 0 ? Math.floor(todayMins * 0.4) + 12 : 0;
        
        // Distribute todayMins to apps
        const pcts = [0.35, 0.25, 0.15, 0.10, 0.05]; 
        for (let i=1; i<=5; i++) {
            const appMins = Math.floor(todayMins * pcts[i-1]);
            const appTimeEl = document.getElementById(`dash-app${i}-time`);
            if (appTimeEl) {
                if (appMins >= 60) appTimeEl.innerText = `${Math.floor(appMins / 60)}h ${appMins % 60}m`;
                else appTimeEl.innerText = `${appMins}m`;
            }
        }

        const insightExceeded = document.getElementById('dash-insight-exceeded');
        if (insightExceeded) {
            let limit = currentChallenge ? currentChallenge.limitMins : dailyLimitMins;
            let exceedCount = sampleData.slice(-7).filter(m => m > limit).length;
            insightExceeded.innerText = exceedCount > 0 ? `You've exceeded your daily limit ${exceedCount} times this week. Stay focused!` : "You haven't exceeded your limit this week. Great job!";
        }

        if (dashProgress) {
            // Circle stroke dasharray is 251. 251 means 0%. 0 means 100%.
            const limit = currentChallenge ? currentChallenge.limitMins : dailyLimitMins;
            const pct = Math.min((todayMins / limit), 1);
            const offset = 251 - (251 * pct);
            dashProgress.style.strokeDashoffset = offset.toString();
            
            // If exceeded limit, make the ring red
            if (todayMins > limit) {
                dashProgress.style.stroke = 'var(--accent-red)';
            } else {
                dashProgress.style.stroke = 'var(--primary)';
            }
        }
    }

    function updateAnalytics() {
        if (!analyticsChart) return;
        
        let totalMins = 0;
        let daysExceeded = 0;
        analyticsChart.innerHTML = ''; 
        
        let daysToShow = 7;
        if (currentAnalyticsPeriod === 'daily') daysToShow = 1;
        else if (currentAnalyticsPeriod === 'monthly') daysToShow = 30;
        
        const displayData = sampleData.slice(-daysToShow);
        const maxScale = Math.max(...displayData, 180);

        analyticsChart.style.gap = daysToShow > 7 ? '2px' : '8px';

        displayData.forEach((mins, i) => {
            totalMins += mins;
            const limitToUse = currentChallenge ? currentChallenge.limitMins : dailyLimitMins;
            const isExceeded = mins > limitToUse;
            if (isExceeded) daysExceeded++;
            
            const heightPct = (mins / maxScale) * 100;
            const barColorStyle = isExceeded ? 'background-color: var(--accent-red);' : 'background-color: var(--accent-green);';
            
            let label = '';
            if (daysToShow <= 7) {
                const labelIdx = (i + sampleData.length - daysToShow) % 7;
                label = daysLabels[(labelIdx + 7) % 7] || '?';
            } else {
                label = (i + 1) % 5 === 0 ? (i+1) : '';
            }

            const wrapper = document.createElement('div');
            wrapper.className = 'bar-wrapper';
            wrapper.style.flex = '1';

            if (daysToShow === 1) label = 'Today';

            wrapper.innerHTML = `
                <div class="bar ${i === displayData.length - 1 ? 'today' : ''}" style="height: ${heightPct}%; ${barColorStyle} min-width: ${daysToShow > 7 ? '4px' : '20px'}; width: 100%;"></div>
                <span style="font-size: ${daysToShow > 7 ? '10px' : '12px'}">${label}</span>
            `;
            analyticsChart.appendChild(wrapper);
        });

        const avgMins = Math.floor(totalMins / displayData.length);
        if (avgEl) avgEl.innerText = `${Math.floor(avgMins / 60)}h ${avgMins % 60}m`;
        if (totalEl) totalEl.innerText = `${Math.floor(totalMins / 60)}h ${totalMins % 60}m`;
        
        const limitToUse = currentChallenge ? currentChallenge.limitMins : dailyLimitMins;
        if (limitEl) limitEl.innerText = `${Math.floor(limitToUse / 60)}h ${limitToUse % 60}m`;
        if (exceededEl) exceededEl.innerText = `${daysExceeded} Days`;

        const topAppEl = document.getElementById('analytics-top-app');
        if (topAppEl) {
            if (currentAnalyticsPeriod === 'daily') topAppEl.innerText = 'Instagram';
            else if (currentAnalyticsPeriod === 'weekly') topAppEl.innerText = 'Social Media';
            else topAppEl.innerText = 'YouTube';
        }
    }

    function updateWalletUI() {
        if (wAvailable) wAvailable.innerText = `₹${wallet.available}`;
        if (wLocked) wLocked.innerText = `₹${wallet.locked}`;
        if (wDeducted) wDeducted.innerText = `-₹${wallet.deducted}`;
        
        // Sync Settings screen
        const sAvailable = document.getElementById('settings-wallet-avail');
        const sLocked = document.getElementById('settings-wallet-lock');
        const sDeducted = document.getElementById('settings-wallet-deduct');
        if (sAvailable) sAvailable.innerText = `₹${wallet.available}`;
        if (sLocked) sLocked.innerText = `₹${wallet.locked}`;
        if (sDeducted) sDeducted.innerText = `-₹${wallet.deducted}`;

        // Sync Dashboard screen
        const dAvailable = document.getElementById('dash-wallet-avail');
        const dLocked = document.getElementById('dash-wallet-lock');
        const dDeducted = document.getElementById('dash-wallet-deduct');
        if (dAvailable) dAvailable.innerText = `₹${wallet.available}`;
        if (dLocked) dLocked.innerText = `₹${wallet.locked}`;
        if (dDeducted) dDeducted.innerText = `-₹${wallet.deducted}`;
    }

    function updateChallengeUI() {
        const sStatus = document.getElementById('settings-challenge-status');
        const sResetBtn = document.getElementById('reset-challenge-btn');
        const dashChallenge = document.getElementById('dash-active-challenge');

        if (!currentChallenge) {
            if (sStatus) sStatus.innerText = 'None';
            if (sResetBtn) sResetBtn.style.display = 'block';
            if (dashChallenge) dashChallenge.style.display = 'none';
            return;
        }

        if (sStatus) sStatus.innerText = currentChallenge.status;
        if (sResetBtn) sResetBtn.style.display = 'none';

        if (dashChallenge) {
            dashChallenge.style.display = 'block';
            document.getElementById('dash-challenge-apps').innerText = currentChallenge.apps.join(', ');
            document.getElementById('dash-challenge-limit').innerText = currentChallenge.timeStr;
            document.getElementById('dash-challenge-days').innerText = `Day ${currentChallenge.currentDay} / ${currentChallenge.totalDays}`;
            const sBadge = document.getElementById('dash-challenge-status');
            sBadge.innerText = currentChallenge.status;
            if (currentChallenge.status === 'Active') {
                sBadge.style.color = 'var(--accent-blue)';
                sBadge.style.background = 'rgba(59, 130, 246, 0.2)';
            } else if (currentChallenge.status === 'Failed') {
                sBadge.style.color = 'var(--accent-red)';
                sBadge.style.background = 'rgba(239, 68, 68, 0.2)';
            } else {
                sBadge.style.color = 'var(--accent-green)';
                sBadge.style.background = 'rgba(16, 185, 129, 0.2)';
            }
        }

        statusEl.innerText = currentChallenge.status;
        dayProgressEl.innerText = `Day ${currentChallenge.currentDay} / ${currentChallenge.totalDays}`;
        const progressPct = ((currentChallenge.currentDay - 1) / currentChallenge.totalDays) * 100;
        progressFillEl.style.width = `${progressPct}%`;

        if (currentChallenge.status === 'Active') {
            heroEl.className = 'challenge-hero active-hero';
            titleEl.innerText = 'Challenge Active';
            descEl.innerText = 'Stay focused and keep your money.';
            simulateBtn.style.display = 'block';
            statusEl.style.color = 'var(--accent-blue)';
            cancelBtn.innerText = 'Cancel Challenge';
            progressFillEl.style.backgroundColor = 'var(--accent-blue)';
        } else if (currentChallenge.status === 'Failed') {
            heroEl.className = 'challenge-hero failed-hero';
            titleEl.innerText = 'Challenge Failed';
            descEl.innerText = 'Limit exceeded';
            simulateBtn.style.display = 'none';
            progressFillEl.style.backgroundColor = 'var(--accent-red)';
            statusEl.style.color = 'var(--accent-red)';
            cancelBtn.innerText = 'Retry Challenge';
        } else if (currentChallenge.status === 'Completed') {
            heroEl.className = 'challenge-hero completed-hero';
            titleEl.innerText = 'Completed';
            descEl.innerText = 'Congratulations! You stayed committed and completed your challenge. Your discipline has paid off.';
            simulateBtn.style.display = 'none';
            progressFillEl.style.width = '100%';
            statusEl.style.color = 'var(--accent-green)';
            progressFillEl.style.backgroundColor = 'var(--accent-green)';
            cancelBtn.innerText = 'Start New Challenge';
        }
    }

    // --- Initialization ---
    setTimeout(() => {
        updateDashboard(sampleData[sampleData.length - 1]);
        updateAnalytics();
        updateWalletUI();
    }, 100);

    // --- Event Listeners ---
    const analyticsTabs = document.querySelectorAll('#analytics-tabs .tab');
    if (analyticsTabs.length > 0) {
        analyticsTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                analyticsTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentAnalyticsPeriod = tab.getAttribute('data-period');
                updateAnalytics();
            });
        });
    }
    let pendingChallenge = null;
    let hasAcceptedTerms = false;
    const paymentModal = document.getElementById('payment-modal');
    const confirmPaymentBtn = document.getElementById('confirm-payment-btn');
    const cancelPaymentBtn = document.getElementById('cancel-payment-btn');
    const termsCheckbox = document.getElementById('terms-checkbox');
    const acceptTermsBtn = document.getElementById('accept-terms-btn');

    if (termsCheckbox && acceptTermsBtn) {
        termsCheckbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                acceptTermsBtn.style.opacity = '1';
                acceptTermsBtn.style.pointerEvents = 'auto';
            } else {
                acceptTermsBtn.style.opacity = '0.5';
                acceptTermsBtn.style.pointerEvents = 'none';
            }
        });

        acceptTermsBtn.addEventListener('click', () => {
            hasAcceptedTerms = true;
            document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
            document.getElementById('challenge').classList.add('active');
            startBtn.click();
        });
    }

    if (startBtn) {
        startBtn.addEventListener('click', () => {
            if (currentChallenge && currentChallenge.status === 'Active') {
                alert("A challenge is already active!");
                return;
            }

            if (!hasAcceptedTerms) {
                document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
                document.getElementById('terms').classList.add('active');
                return;
            }

            const selectedApps = Array.from(document.querySelectorAll('.app-checkbox input:checked')).map(cb => cb.value);
            const hours = parseInt(document.getElementById('limit-hours').value) || 0;
            const mins = parseInt(document.getElementById('limit-mins').value) || 0;
            const totalLimitMins = (hours * 60) + mins;
            const days = parseInt(document.getElementById('challenge-days').value) || 15;
            const amount = parseInt(document.getElementById('challenge-amount').value) || 100;

            if (totalLimitMins <= 0) {
                alert("Please set a valid time limit.");
                return;
            }

            if (amount < 100) {
                alert("Minimum challenge amount is ₹100");
                return;
            }

            // Wallet check
            if (wallet.locked === 0 && wallet.available < amount) {
                alert("Not enough available money to lock!");
                return;
            }

            let timeStr = "";
            if (hours > 0) timeStr += `${hours}h `;
            if (mins > 0 || hours === 0) timeStr += `${mins}m`;

            pendingChallenge = {
                apps: selectedApps,
                limitMins: totalLimitMins,
                totalDays: days,
                currentDay: 1,
                amount: amount,
                timeStr: timeStr.trim()
            };

            // Populate Modal
            document.getElementById('pm-apps').innerText = selectedApps.length > 0 ? selectedApps.join(', ') : 'None';
            document.getElementById('pm-limit').innerText = pendingChallenge.timeStr;
            document.getElementById('pm-duration').innerText = `${days} Days`;
            document.getElementById('pm-amount').innerText = `₹${amount}`;
            
            confirmPaymentBtn.innerText = `Confirm & Lock ₹${amount}`;
            confirmPaymentBtn.disabled = false;
            
            // Show modal
            paymentModal.style.display = 'flex';
        });
    }

    if (cancelPaymentBtn) {
        cancelPaymentBtn.addEventListener('click', () => {
            paymentModal.style.display = 'none';
            pendingChallenge = null;
        });
    }

    if (confirmPaymentBtn) {
        confirmPaymentBtn.addEventListener('click', () => {
            if (!pendingChallenge) return;

            // Loading state
            confirmPaymentBtn.innerText = 'Processing...';
            confirmPaymentBtn.disabled = true;

            setTimeout(() => {
                // Execute logic
                if (wallet.locked === 0) {
                    wallet.available -= pendingChallenge.amount;
                    wallet.locked += pendingChallenge.amount;
                    updateWalletUI();
                }

                currentChallenge = {
                    ...pendingChallenge,
                    amount: wallet.locked,
                    status: 'Active'
                };
                
                dailyLimitMins = currentChallenge.limitMins;

                document.getElementById('display-apps').innerText = currentChallenge.apps.length > 0 ? currentChallenge.apps.join(', ') : 'None';
                document.getElementById('display-limit').innerText = currentChallenge.timeStr;
                document.getElementById('display-amount').innerText = `₹${wallet.locked}`;
                
                updateChallengeUI();
                updateAnalytics();
                updateDashboard(sampleData[sampleData.length - 1]);

                setupView.style.display = 'none';
                activeView.style.display = 'block';
                
                paymentModal.style.display = 'none';
                pendingChallenge = null;
            }, 1000); // 1 second simulation
        });
    }

    if (simulateBtn) {
        simulateBtn.addEventListener('click', () => {
            if (!currentChallenge || currentChallenge.status !== 'Active') return;

            // Simulate random usage for the day (up to limit + 30 mins)
            const randomUsage = Math.floor(Math.random() * (currentChallenge.limitMins + 30));
            
            // Add to sample data and shift
            sampleData.push(randomUsage);
            updateDashboard(randomUsage);
            updateAnalytics();
            
            if (randomUsage > currentChallenge.limitMins) {
                currentChallenge.status = 'Failed';
                alert(`You used ${Math.floor(randomUsage/60)}h ${randomUsage%60}m today, exceeding your limit! Your money remains locked until you complete a challenge.`);
                // Money stays locked
            } else {
                alert(`You stayed under the limit today (${Math.floor(randomUsage/60)}h ${randomUsage%60}m). Great job!`);
                if (currentChallenge.currentDay >= currentChallenge.totalDays) {
                    currentChallenge.status = 'Completed';
                    // Unlock full amount
                    wallet.available += wallet.locked;
                    wallet.locked = 0;
                    updateWalletUI();
                } else {
                    currentChallenge.currentDay++;
                }
            }
            updateChallengeUI();
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            if (currentChallenge && currentChallenge.status === 'Failed') {
                // Retry Challenge
                currentChallenge.status = 'Active';
                currentChallenge.currentDay = 1;
                updateChallengeUI();
                alert("Challenge restarted! Your money is still locked. Good luck!");
                return;
            }

            if (currentChallenge && currentChallenge.status === 'Active') {
                // Quit early -> lose 50%
                const penalty = Math.ceil(wallet.locked * 0.5);
                alert(`You quit the challenge early. You lost ₹${penalty} (50% of locked amount).`);
                wallet.deducted += penalty;
                wallet.available += (wallet.locked - penalty);
                wallet.locked = 0;
                updateWalletUI();
            }

            currentChallenge = null;
            activeView.style.display = 'none';
            setupView.style.display = 'flex'; // Reset to setup view
            
            // Reset styles
            heroEl.className = 'challenge-hero active-hero';
            simulateBtn.style.display = 'block';
            cancelBtn.innerText = 'Cancel Challenge';
            progressFillEl.style.backgroundColor = 'var(--accent-blue)';
        });
    }

    // Settings mock actions
    const viewDataBtn = document.getElementById('view-data-btn');
    const deleteDataBtn = document.getElementById('delete-data-btn');
    const resetChallengeBtn = document.getElementById('reset-challenge-btn');
    const viewTransactionsBtn = document.getElementById('view-transactions-btn');

    if (viewDataBtn) {
        viewDataBtn.addEventListener('click', () => {
            alert("This is a mock app. No real personal data is stored or sent to any servers.");
        });
    }

    if (deleteDataBtn) {
        deleteDataBtn.addEventListener('click', () => {
            const confirmed = confirm("Are you sure you want to delete all your simulated data? This cannot be undone.");
            if (confirmed) {
                sampleData = [];
                for (let i = 0; i < 30; i++) sampleData.push(0);
                updateDashboard(0);
                updateAnalytics();
                alert("Simulated data deleted successfully.");
            }
        });
    }

    if (resetChallengeBtn) {
        resetChallengeBtn.addEventListener('click', () => {
            alert("Historical challenge data has been reset.");
        });
    }

    if (viewTransactionsBtn) {
        viewTransactionsBtn.addEventListener('click', () => {
            alert("Mock Transaction History:\n- Locked ₹100 for Social Media\n- Deducted ₹50 early quit");
        });
    }

    // Chatbot Logic
    const chatbotFab = document.getElementById('chatbot-fab');
    const chatbotModal = document.getElementById('chatbot-modal');
    const closeChatbotBtn = document.getElementById('close-chatbot');
    const chatbotSendBtn = document.getElementById('chatbot-send-btn');
    const chatbotInput = document.getElementById('chatbot-input');
    const chatbotMessages = document.getElementById('chatbot-messages');

    if (chatbotFab && chatbotModal) {
        chatbotFab.addEventListener('click', () => {
            chatbotModal.style.display = chatbotModal.style.display === 'none' ? 'flex' : 'none';
        });

        closeChatbotBtn.addEventListener('click', () => {
            chatbotModal.style.display = 'none';
        });

        const handleSend = () => {
            const text = chatbotInput.value.trim();
            if (!text) return;

            // Add user message
            const userMsg = document.createElement('div');
            userMsg.className = 'message user';
            userMsg.innerText = text;
            chatbotMessages.appendChild(userMsg);
            chatbotInput.value = '';
            chatbotMessages.scrollTop = chatbotMessages.scrollHeight;

            // Mock bot response
            setTimeout(() => {
                const botMsg = document.createElement('div');
                botMsg.className = 'message bot';
                botMsg.innerText = "I'm a mock assistant! I can't process your request right now, but stay focused on your challenge!";
                chatbotMessages.appendChild(botMsg);
                chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
            }, 600);
        };

        chatbotSendBtn.addEventListener('click', handleSend);
        chatbotInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSend();
        });
    }
});

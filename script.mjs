/**
 * ============================================
 * مدير المصاريف المنزلية الذكي
 * مع إدخال صوتي وتصنيف تلقائي وألوان حيوية
 * @version 3.0.0
 * ============================================
 */

// ========== 1. المتغيرات العامة ==========
let expenses = []; //تخزين جميع المصروفات المسجلة
let savingsGoals = []; //تخزين أهداف الحصالة
let monthlySalary = 5000; //الراتب الشهري المستخدم لحساب الادخار
let savingPercent = 5; //نسبة الادخار من الراتب (5%-20%)
let recognition = null; //كائن التعرف على الصوت
let expenseChart = null; //المخطط الدائري (Chart.js)
let trendChart = null;

// ========== 2. دوال التحميل والحفظ ==========

/**
 * تحميل جميع البيانات من LocalStorage
 */
function loadData() {
    expenses = JSON.parse(localStorage.getItem('homeExpenses') || '[]'); //JSON.parse يحول النص إلى مصفوفة حقيقية


    savingsGoals = JSON.parse(localStorage.getItem('savingsGoals') || '[]');
    monthlySalary = parseFloat(localStorage.getItem('monthlySalary') || '5000'); //parseFloat يحول النص إلى رقم عشري
    savingPercent = parseInt(localStorage.getItem('savingPercent') || '5'); //parseInt يحول النص إلى عدد صحيح
    
    document.getElementById('monthlySalary').value = monthlySalary; // تحديث واجهة المستخدم يالقيم المحفوظة ويلي تحتيها كمان
    document.getElementById('savingPercentSelect').value = savingPercent;
    
    updateUI(); 
}

/**
 * حفظ جميع البيانات في LocalStorage
 */
function saveData() {
    localStorage.setItem('homeExpenses', JSON.stringify(expenses)); // هاي شغلها عكس JSON.parse
    localStorage.setItem('savingsGoals', JSON.stringify(savingsGoals));
    localStorage.setItem('monthlySalary', monthlySalary);
    localStorage.setItem('savingPercent', savingPercent);
}

// ========== 3. دوال الحسابات والإحصائيات ==========

/**
 * حساب إجمالي المصروفات
 */
function getTotalExpenses() {
    return expenses.reduce((sum, e) => sum + e.amount, 0);
}

/**
 * حساب متوسط المصروف اليومي
 */
function getDailyAverage() {
    const total = getTotalExpenses();
    return total / 30;
}

/**
 * إجمالي المدخرات من الأهداف
 */
function getTotalSaved() {
    return savingsGoals.reduce((sum, g) => sum + (g.current || 0), 0);
}

/**
 * أعلى فئة إنفاق
 */
function getTopCategory() {
    if (expenses.length === 0) return '-';
    const categories = ['طعام', 'فواتير', 'إيجار', 'مواصلات', 'صحة', 'أطفال', 'تنظيف', 'ترفيه'];
    const totals = categories.map(cat => 
        expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0)
    );
    const maxIndex = totals.indexOf(Math.max(...totals));
    return categories[maxIndex];
}

/**
 * المبلغ المدخر شهرياً من الراتب
 */
function getMonthlySavings() {
    return (monthlySalary * savingPercent) / 100;
}

/**
 * بيانات المخطط الدائري
 */
function getChartData() {
    const categories = ['طعام', 'فواتير', 'إيجار', 'مواصلات', 'صحة', 'أطفال', 'تنظيف', 'ترفيه'];
    return categories.map(cat => 
        expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0)
    );
}

// ========== 4. دوال العرض ==========

/**
 * عرض أقسام المصروفات
 */
function renderCategories() {
    const categories = [
        { name: 'طعام', icon: 'fa-utensils', color: '#FFD93D' },
        { name: 'فواتير', icon: 'fa-bolt', color: '#FF8400' },
        { name: 'إيجار', icon: 'fa-building', color: '#4CAF50' },
        { name: 'مواصلات', icon: 'fa-car', color: '#00B4D8' },
        { name: 'صحة', icon: 'fa-heartbeat', color: '#FF4444' },
        { name: 'أطفال', icon: 'fa-baby', color: '#9B59B6' },
        { name: 'تنظيف', icon: 'fa-broom', color: '#1ABC9C' },
        { name: 'ترفيه', icon: 'fa-gamepad', color: '#E74C3C' }
    ];
    
    const container = document.getElementById('categoriesGrid');
    if (!container) return;
    
    const categoryTotals = {};
    expenses.forEach(e => {
        categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });
    
    container.innerHTML = categories.map(cat => `
        <div class="category-card" onclick="quickAdd('${cat.name}')">
            <div class="category-icon" style="background: rgba(${hexToRgb(cat.color)},0.15)">
                <i class="fas ${cat.icon}" style="color: ${cat.color}"></i>
            </div>
            <h4>${cat.name}</h4>
            <div class="category-amount">${(categoryTotals[cat.name] || 0).toFixed(2)} شيكل</div>
        </div>
    `).join('');
}

/**
 * تحويل اللون الست عشري إلى RGB
 */
function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '255,217,61';
}

/**
 * عرض قائمة المصروفات
 */
function renderExpensesList() {
    const container = document.getElementById('expensesList');
    if (!container) return;
    
    const sorted = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20);
    
    if (sorted.length === 0) {
        container.innerHTML = '<div class="empty-state">لا توجد مصروفات مسجلة</div>';
        return;
    }
    
    container.innerHTML = sorted.map(e => `
        <div class="expense-item">
            <div>
                <strong>${e.amount.toFixed(2)} ر.س</strong>
                <div>${e.category}</div>
                <small>${e.date}</small>
                ${e.description ? `<div><small>📝 ${e.description}</small></div>` : ''}
            </div>
            <div>
                <button onclick="deleteExpense(${e.id})" style="background:#e74c3c; border:none; padding:5px 10px; border-radius:8px; cursor:pointer; color:white;">🗑️</button>
            </div>
        </div>
    `).join('');
}

/**
 * عرض أهداف الحصالة
 */
function renderGoals() {
    const container = document.getElementById('goalsList');
    if (!container) return;
    
    if (savingsGoals.length === 0) {
        container.innerHTML = '<div class="empty-state">لا توجد أهداف، أضف هدفك الأول!</div>';
        return;
    }
    
    const noteColors = {
        yellow: 'note-yellow',
        green: 'note-green',
        blue: 'note-blue',
        purple: 'note-purple',
        orange: 'note-orange'
    };
    
    container.innerHTML = savingsGoals.map(goal => {
        const percentage = (goal.current / goal.target) * 100;
        return `
            <div class="goal-card">
                <div class="goal-note ${noteColors[goal.noteColor] || 'note-purple'}">
                    <i class="fas fa-quote-right"></i>
                    <strong>💭 ملاحظة الهدف:</strong>
                    <p style="margin-top: 8px;">${goal.note || 'لا توجد ملاحظة'}</p>
                </div>
                <h3><i class="fas fa-bullseye"></i> ${goal.name}</h3>
                <div class="goal-progress">
                    <div class="goal-progress-fill" style="width: ${Math.min(percentage, 100)}%">
                        ${percentage.toFixed(0)}%
                    </div>
                </div>
                <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                    <span>💰 الحالي: ${goal.current.toFixed(2)} شيكل </span>
                    <span>🎯 الهدف: ${goal.target.toFixed(2)} شيكل </span>
                </div>
                <div style="display: flex; gap: 10px;">
                    <input type="number" id="addAmount_${goal.id}" placeholder="أضف مبلغ" step="0.01" class="btn-small" style="width: 120px;">
                    <button onclick="addToGoal(${goal.id})" class="btn-primary btn-small">➕ أضف</button>
                    <button onclick="deleteGoal(${goal.id})" class="btn-primary btn-small" style="background:#e74c3c;">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * تحديث جميع عناصر الواجهة
 */
function updateUI() {
    const total = getTotalExpenses();
    const avg = getDailyAverage();
    const totalSaved = getTotalSaved();
    const topCat = getTopCategory();
    
    document.getElementById('totalExpenses').innerText = total.toFixed(2);
    document.getElementById('dailyAvg').innerText = avg.toFixed(2);
    document.getElementById('savingsTotal').innerText = totalSaved.toFixed(2);
    document.getElementById('topCategory').innerHTML = topCat;
    document.getElementById('savingsPercent').innerHTML = `${savingPercent}% من الراتب`;
    
    renderCategories();
    renderExpensesList();
    renderGoals();
    updateCharts();
}

// ========== 5. دوال CRUD للمصروفات ==========

/**
 * إضافة مصروف جديد
 */
function addExpense(amount, category, date, description) {
    const expense = {
        id: Date.now(),
        amount: parseFloat(amount),
        category,
        date,
        description: description || ''
    };
    expenses.push(expense);
    saveData();
    updateUI();
    showNotification(`✅ تم إضافة ${amount} شيكل-${category}`);
}

/**
 * حذف مصروف
 */
window.deleteExpense = function(id) {
    if (confirm('هل أنت متأكد من الحذف؟')) {
        expenses = expenses.filter(e => e.id !== id);
        saveData();
        updateUI();
        showNotification('🗑️ تم الحذف');
    }
};

/**
 * إضافة سريعة من بطاقة الفئة
 */
window.quickAdd = function(category) {
    const amount = prompt(`أدخل المبلغ لـ ${category}:`);
    if (amount && !isNaN(amount) && amount > 0) {
        const today = new Date().toISOString().split('T')[0];
        addExpense(amount, category, today, `إضافة سريعة - ${category}`);
    }
};

// ========== 6. دوال الحصالة والأهداف ==========

/**
 * إضافة مبلغ إلى هدف
 */
window.addToGoal = function(id) {
    const input = document.getElementById(`addAmount_${id}`);
    const amount = parseFloat(input.value);
    if (amount && amount > 0) {
        const goal = savingsGoals.find(g => g.id === id);
        if (goal) {
            goal.current = (goal.current || 0) + amount;
            saveData();
            renderGoals();
            updateUI();
            showNotification(`✅ تم إضافة ${amount} شيكل إلى ${goal.name}`);
            input.value = '';
            
            // إذا تم تحقيق الهدف
            if (goal.current >= goal.target) {
                showNotification(`🎉🎉🎉 مبروك! لقد حققت هدف "${goal.name}"! 🎉🎉🎉`);
            }
        }
    }
};

/**
 * حذف هدف
 */
window.deleteGoal = function(id) {
    if (confirm('هل تريد حذف هذا الهدف؟')) {
        savingsGoals = savingsGoals.filter(g => g.id !== id);
        saveData();
        renderGoals();
        updateUI();
        showNotification('🗑️ تم حذف الهدف');
    }
};

// ========== الإدخال الصوتي المحسن ==========

/**
 * تهيئة الإدخال الصوتي مع معالجة الأخطاء
 */
function initVoiceRecognition() {
    // التحقق من دعم المتصفح
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        const voiceBtn = document.getElementById('voiceBtn');
        if (voiceBtn) {
            voiceBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> ❌ متصفحك لا يدعم الصوت - استخدم Chrome';
            voiceBtn.disabled = true;
            voiceBtn.style.opacity = '0.5';
            voiceBtn.style.cursor = 'not-allowed';
        }
        showNotification('⚠️ متصفحك لا يدعم الإدخال الصوتي. يرجى استخدام متصفح Chrome');
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.lang = 'ar-SA';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    
    const voiceBtn = document.getElementById('voiceBtn');
    const voiceResult = document.getElementById('voiceResult');
    const voiceText = document.getElementById('voiceText');
    const voiceClassification = document.getElementById('voiceClassification');
    
    if (!voiceBtn) return;
    
    voiceBtn.addEventListener('click', async () => {
        // طلب إذن الميكروفون بشكل صريح
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
        } catch (err) {
            showNotification('❌ يرجى السماح بالوصول إلى الميكروفون');
            console.error('Microphone permission error:', err);
            return;
        }
        
        voiceBtn.classList.add('listening');
        voiceBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> 🎤 جاري الاستماع... تحدث الآن';
        voiceBtn.style.animation = 'blink 1s infinite';
        
        try {
            recognition.start();
        } catch (e) {
            voiceBtn.classList.remove('listening');
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i> 🎙️ سجل فاتورتك بالصوت...';
            showNotification('❌ حدث خطأ، حاول مرة أخرى');
        }
    });
    
    recognition.onstart = () => {
        console.log('🎤 بدأ الاستماع...');
    };
    
    recognition.onsoundstart = () => {
        console.log('🔊 تم اكتشاف صوت');
    };
    
    recognition.onsoundend = () => {
        console.log('🔇 انتهى الصوت');
    };
    
    recognition.onresult = (event) => {
        if (!event.results || event.results.length === 0) {
            showNotification('❌ لم يتم التعرف على أي كلام، حاول مرة أخرى');
            return;
        }
        
        const text = event.results[0][0].transcript;
        console.log('🎤 النص المتعرف عليه:', text);
        
        if (voiceText) voiceText.innerHTML = `🎤 قال: "${text}"`;
        if (voiceResult) voiceResult.classList.add('show');
        
        // تحليل النص واستخراج المعلومات
        const result = analyzeVoiceText(text);
        
        if (voiceClassification) {
            voiceClassification.innerHTML = `
                <p>📊 التصنيف التلقائي:</p>
                <span class="voice-badge" style="background:${result.categoryColor}20; color:${result.categoryColor}; border:1px solid ${result.categoryColor}">
                    💰 المبلغ: ${result.amount} شيكل
                </span>
                <span class="voice-badge" style="background:${result.categoryColor}20; color:${result.categoryColor}; border:1px solid ${result.categoryColor}">
                    🏷️ الفئة: ${result.category}
                </span>
                <span class="voice-badge" style="background:${result.categoryColor}20; color:${result.categoryColor}; border:1px solid ${result.categoryColor}">
                    📅 التاريخ: اليوم
                </span>
            `;
        }
        
        // إضافة المصروف تلقائياً إذا تم العثور على مبلغ
        if (result.amount > 0) {
            const today = new Date().toISOString().split('T')[0];
            addExpense(result.amount, result.category, today, text);
            showNotification(`🎙️ ✅ تمت إضافة ${result.amount} شيكل   - ${result.category} عبر الصوت`);
        } else {
            showNotification('❌ لم يتم العثور على مبلغ في النص المنطوق. مثال: "أضف 50 شيكل طعام"');
        }
        
        // إخفاء النتيجة بعد 5 ثوانٍ
        setTimeout(() => {
            if (voiceResult) voiceResult.classList.remove('show');
        }, 5000);
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        
        let errorMessage = '';
        switch (event.error) {
            case 'not-allowed':
                errorMessage = '❌ يرجى السماح بالوصول إلى الميكروفون في إعدادات المتصفح';
                break;
            case 'no-speech':
                errorMessage = '❌ لم يتم اكتشاف أي صوت، حاول مرة أخرى وتحدث بوضوح';
                break;
            case 'audio-capture':
                errorMessage = '❌ لا يوجد ميكروفون متصل. تأكد من توصيل الميكروفون';
                break;
            case 'network':
                errorMessage = '❌ مشكلة في الاتصال بالإنترنت، تأكد من اتصالك';
                break;
            default:
                errorMessage = `❌ خطأ: ${event.error}. حاول مرة أخرى`;
        }
        
        showNotification(errorMessage);
        
        voiceBtn.classList.remove('listening');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i> 🎙️ سجل فاتورتك بالصوت...';
        voiceBtn.style.animation = '';
    };
    
    recognition.onend = () => {
        voiceBtn.classList.remove('listening');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i> 🎙️ سجل فاتورتك بالصوت...';
        voiceBtn.style.animation = '';
        console.log('🎤 انتهى الاستماع');
    };
}

/**
 * تحليل النص الصوتي مع دعم أفضل للغة العربية
 */
function analyzeVoiceText(text) {
    // استخراج الأرقام العربية والإنجليزية
    let arabicNumbers = text.match(/[٠-٩]+/g);
    let englishNumbers = text.match(/[0-9]+/g);
    
    let amount = 0;
    
    // تحويل الأرقام العربية إلى أرقام إنجليزية
    if (arabicNumbers) {
        const arabicToEnglish = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
        let englishNumber = '';
        for (let char of arabicNumbers[0]) {
            englishNumber += arabicToEnglish[char] || char;
        }
        amount = parseInt(englishNumber);
    } else if (englishNumbers) {
        amount = parseInt(englishNumbers[0]);
    }
    
    // كلمات البحث لتحديد الفئة
    const keywords = {
        'فواتير': ['كهرباء', 'ماء', 'نت', 'فواتير', 'فاتورة', 'انترنت', 'غاز'],
        'إيجار': ['إيجار', 'سكن', 'بيت', 'منزل', 'شقة'],
        'مواصلات': ['مواصلات', 'بنزين', 'تاكسي', 'باص', 'سيارة', 'اوبر', 'كريم', 'ديزل'],
        'صحة': ['صحة', 'دواء', 'دكتور', 'مستشفى', 'علاج', 'عيادة', 'طب', 'اسنان'],
        'أطفال': ['أطفال', 'مدرسة', 'ألعاب', 'طفل', 'دراسة', 'كتب', 'حضانة'],
        'تنظيف': ['تنظيف', 'منظفات', 'صابون', 'نظافة', 'شامبو'],
        'ترفيه': ['ترفيه', 'سينما', 'مطعم', 'قهوة', 'كافيه', 'فطور', 'غداء', 'عشاء', 'بوفيه']
    };
    
    let category = 'طعام';
    let categoryColor = '#FFD93D';
    
    for (const [cat, words] of Object.entries(keywords)) {
        for (const word of words) {
            if (text.includes(word)) {
                category = cat;
                switch(cat) {
                    case 'فواتير': categoryColor = '#FF8400'; break;
                    case 'إيجار': categoryColor = '#4CAF50'; break;
                    case 'مواصلات': categoryColor = '#00B4D8'; break;
                    case 'صحة': categoryColor = '#FF4444'; break;
                    case 'أطفال': categoryColor = '#9B59B6'; break;
                    case 'تنظيف': categoryColor = '#1ABC9C'; break;
                    case 'ترفيه': categoryColor = '#E74C3C'; break;
                }
                break;
            }
        }
    }
    
    return { amount, category, categoryColor };
}
// ========== 8. المخططات البيانية ==========

/**
 * تحديث المخططات البيانية
 */
function updateCharts() {
    const ctx = document.getElementById('expenseChart')?.getContext('2d');
    if (ctx) {
        if (expenseChart) expenseChart.destroy();
        expenseChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['طعام', 'فواتير', 'إيجار', 'مواصلات', 'صحة', 'أطفال', 'تنظيف', 'ترفيه'],
                datasets: [{ 
                    data: getChartData(), 
                    backgroundColor: ['#FFD93D', '#FF8400', '#4CAF50', '#00B4D8', '#FF4444', '#9B59B6', '#1ABC9C', '#E74C3C'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { position: 'bottom', rtl: true, labels: { font: { size: 12 } } }
                }
            }
        });
    }
}

// ========== 9. الإشعارات ==========

/**
 * عرض إشعار منبثق
 */
function showNotification(msg) {
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.innerHTML = msg;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 2500);
}

// ========== 10. التنقل والتبويبات ==========

/**
 * التبديل بين التبويبات
 */
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    const targetTab = document.getElementById(`${tabId}Tab`);
    if (targetTab) targetTab.classList.add('active');
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tabId) {
            btn.classList.add('active');
        }
    });
}

// ========== 11. تهيئة الصفحة والأحداث ==========

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initVoiceRecognition();
    
    // أحداث النماذج والأزرار
    const monthlySalaryInput = document.getElementById('monthlySalary');
    if (monthlySalaryInput) {
        monthlySalaryInput.addEventListener('change', () => {
            monthlySalary = parseFloat(monthlySalaryInput.value) || 0;
            saveData();
            updateUI();
        });
    }
    
    const savingPercentSelect = document.getElementById('savingPercentSelect');
    if (savingPercentSelect) {
        savingPercentSelect.addEventListener('change', () => {
            savingPercent = parseInt(savingPercentSelect.value);
            saveData();
            updateUI();
        });
    }
    
    const calculateBtn = document.getElementById('calculateSavingsBtn');
    if (calculateBtn) {
        calculateBtn.addEventListener('click', () => {
            const monthlySave = getMonthlySavings();
            showNotification(`💰 المدخرات الشهرية: ${monthlySave.toFixed(2)} شيكل`);
        });
    }
    
    const expenseForm = document.getElementById('expenseForm');
    if (expenseForm) {
        expenseForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const amount = document.getElementById('expenseAmount').value;
            const category = document.getElementById('expenseCategory').value;
            const date = document.getElementById('expenseDate').value;
            const desc = document.getElementById('expenseDesc').value;
            if (amount && category && date) {
                addExpense(amount, category, date, desc);
                expenseForm.reset();
                document.getElementById('expenseDate').value = new Date().toISOString().split('T')[0];
            } else {
                showNotification('يرجى تعبئة جميع الحقول الإجبارية');
            }
        });
    }
    
    const goalForm = document.getElementById('goalForm');
    if (goalForm) {
        goalForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('goalName').value;
            const target = parseFloat(document.getElementById('goalTarget').value);
            const noteColor = document.getElementById('goalNoteColor').value;
            const note = document.getElementById('goalNote').value;
            if (name && target) {
                savingsGoals.push({
                    id: Date.now(),
                    name,
                    target,
                    current: 0,
                    noteColor,
                    note: note || '🎯 هدف جديد'
                });
                saveData();
                renderGoals();
                updateUI();
                goalForm.reset();
                showNotification(`✅ تم إضافة هدف: ${name}`);
            }
        });
    }
    
    // أزرار التنقل
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.getAttribute('data-tab'));
        });
    });
    
    // زر الوضع الليلي
    const darkModeBtn = document.getElementById('darkModeBtn');
    if (darkModeBtn) {
        darkModeBtn.addEventListener('click', () => {
            document.body.classList.toggle('light-mode');
        });
    }
    
    // التاريخ الافتراضي
    const expenseDate = document.getElementById('expenseDate');
    if (expenseDate) {
        expenseDate.value = new Date().toISOString().split('T')[0];
    }
    
    // أزرار الإدخال السريع
    const quickAmounts = [10, 20, 50, 100, 200];
    const quickContainer = document.getElementById('quickButtons');
    if (quickContainer) {
        quickContainer.innerHTML = quickAmounts.map(a => `
            <button class="quick-btn" onclick="quickAddWithAmount(${a})">${a} شيكل</button>
        `).join('');
    }
});

/**
 * إضافة سريعة بمبلغ محدد
 */
window.quickAddWithAmount = function(amount) {
    const category = prompt('اختر الفئة (طعام، فواتير، إيجار، مواصلات، صحة، أطفال، تنظيف، ترفيه):', 'طعام');
    if (category) {
        const today = new Date().toISOString().split('T')[0];
        addExpense(amount, category, today, `إضافة سريعة`);
    }
};
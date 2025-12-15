document.addEventListener('DOMContentLoaded', function() {
    const DEFAULT_DATA = {
        cryptos: [],
        lastUpdated: new Date().toISOString(),
        totalValue: 0,
        totalProfit: 0
    };
    
    let cryptos = [];
    let currentEditId = null;
    let currentPrices = {};
    
    const elements = {
        homeLink: document.getElementById('home-link'),
        cryptoLink: document.getElementById('crypto-link'),
        homePage: document.getElementById('home-page'),
        cryptoPage: document.getElementById('crypto-page'),
        addModal: document.getElementById('add-modal'),
        editModal: document.getElementById('edit-modal'),
        notification: document.getElementById('notification'),
        notificationMessage: document.getElementById('notification-message'),
        portfolioList: document.getElementById('portfolio-list'),
        cryptoList: document.getElementById('crypto-list'),
        totalBalance: document.getElementById('total-balance'),
        totalValue: document.getElementById('total-value'),
        cryptoCount: document.getElementById('crypto-count'),
        profitLoss: document.getElementById('profit-loss'),
        searchInput: document.getElementById('search-crypto'),
        sortSelect: document.getElementById('sort-crypto')
    };
    
    function initStorage() {
        if (!localStorage.getItem('pogaFinanceData')) {
            localStorage.setItem('pogaFinanceData', JSON.stringify(DEFAULT_DATA));
            localStorage.setItem('pogaVersion', '1.0.0');
        }
    }
    
    function loadFromStorage() {
        const data = JSON.parse(localStorage.getItem('pogaFinanceData'));
        return data || DEFAULT_DATA;
    }
    
    function saveToStorage(data) {
        localStorage.setItem('pogaFinanceData', JSON.stringify(data));
        localStorage.setItem('pogaLastUpdate', new Date().toISOString());
        updateUI();
    }
    
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    function generateCurrentPrice(basePrice) {
        const change = (Math.random() - 0.5) * 0.2;
        return basePrice * (1 + change);
    }
    
    function calculateCryptoValue(crypto) {
        if (!currentPrices[crypto.symbol]) {
            currentPrices[crypto.symbol] = generateCurrentPrice(crypto.buyPrice);
        }
        
        const currentValue = crypto.amount * currentPrices[crypto.symbol];
        const investedValue = crypto.amount * crypto.buyPrice;
        const profit = currentValue - investedValue;
        const profitPercentage = (profit / investedValue) * 100;
        
        return {
            currentValue: parseFloat(currentValue.toFixed(2)),
            investedValue: parseFloat(investedValue.toFixed(2)),
            profit: parseFloat(profit.toFixed(2)),
            profitPercentage: parseFloat(profitPercentage.toFixed(2)),
            currentPrice: parseFloat(currentPrices[crypto.symbol].toFixed(2))
        };
    }
    
    function calculateTotals() {
        let totalValue = 0;
        let totalProfit = 0;
        
        cryptos.forEach(crypto => {
            const values = calculateCryptoValue(crypto);
            totalValue += values.currentValue;
            totalProfit += values.profit;
        });
        
        return {
            totalValue: parseFloat(totalValue.toFixed(2)),
            totalProfit: parseFloat(totalProfit.toFixed(2))
        };
    }
    
    function showNotification(message, type = 'success') {
        elements.notificationMessage.textContent = message;
        
        const icon = elements.notification.querySelector('i');
        if (type === 'success') {
            icon.className = 'fas fa-check-circle';
            elements.notification.style.background = 'rgba(16, 185, 129, 0.9)';
        } else if (type === 'error') {
            icon.className = 'fas fa-exclamation-circle';
            elements.notification.style.background = 'rgba(239, 68, 68, 0.9)';
        } else {
            icon.className = 'fas fa-info-circle';
            elements.notification.style.background = 'rgba(41, 196, 255, 0.9)';
        }
        
        elements.notification.classList.add('show');
        
        setTimeout(() => {
            elements.notification.classList.remove('show');
        }, 3000);
    }
    
    function addCrypto(name, symbol, amount, price) {
        const crypto = {
            id: generateId(),
            name: name.trim(),
            symbol: symbol.trim().toUpperCase(),
            amount: parseFloat(amount),
            buyPrice: parseFloat(price),
            addedDate: new Date().toISOString()
        };
        
        const data = loadFromStorage();
        data.cryptos.push(crypto);
        saveToStorage(data);
        
        showNotification(`${crypto.name} u shtua në portofol!`, 'success');
        loadCryptos();
    }
    
    function updateCrypto(id, name, symbol, amount, price) {
        const data = loadFromStorage();
        const index = data.cryptos.findIndex(c => c.id === id);
        
        if (index !== -1) {
            data.cryptos[index] = {
                ...data.cryptos[index],
                name: name.trim(),
                symbol: symbol.trim().toUpperCase(),
                amount: parseFloat(amount),
                buyPrice: parseFloat(price)
            };
            
            saveToStorage(data);
            showNotification(`${name} u përditësua!`, 'success');
            loadCryptos();
        }
    }
    
    function deleteCrypto(id) {
        if (confirm('A jeni i sigurt që dëshironi të fshini këtë kriptomonedhë?')) {
            const data = loadFromStorage();
            const cryptoIndex = data.cryptos.findIndex(c => c.id === id);
            
            if (cryptoIndex !== -1) {
                const cryptoName = data.cryptos[cryptoIndex].name;
                data.cryptos.splice(cryptoIndex, 1);
                saveToStorage(data);
                showNotification(`${cryptoName} u fshi nga portofoli!`, 'success');
                loadCryptos();
            }
        }
    }
    
    function loadCryptos() {
        const data = loadFromStorage();
        cryptos = data.cryptos;
        
        updateCurrentPrices();
        renderPortfolio();
        renderCryptoList();
        updateUI();
    }
    
    function updateCurrentPrices() {
        cryptos.forEach(crypto => {
            if (!currentPrices[crypto.symbol]) {
                currentPrices[crypto.symbol] = generateCurrentPrice(crypto.buyPrice);
            }
        });
    }
    
    function renderPortfolio() {
        if (cryptos.length === 0) {
            elements.portfolioList.innerHTML = `
                <div class="empty-portfolio">
                    <i class="fas fa-coins"></i>
                    <p>Nuk keni asnjë kriptomonedhë në portofol</p>
                    <button class="btn btn-outline" id="add-first-btn">
                        <i class="fas fa-plus"></i> Shto të Parën
                    </button>
                </div>
            `;
            
            document.getElementById('add-first-btn')?.addEventListener('click', () => {
                document.getElementById('add-crypto-btn').click();
            });
            return;
        }
        
        const sortedCryptos = [...cryptos].sort((a, b) => {
            const aValue = calculateCryptoValue(a).currentValue;
            const bValue = calculateCryptoValue(b).currentValue;
            return bValue - aValue;
        });
        
        elements.portfolioList.innerHTML = sortedCryptos.slice(0, 3).map(crypto => {
            const values = calculateCryptoValue(crypto);
            
            return `
                <div class="crypto-item">
                    <div class="crypto-info">
                        <div class="crypto-icon" style="background: linear-gradient(135deg, ${getRandomColor()})">
                            ${crypto.symbol.charAt(0)}
                        </div>
                        <div class="crypto-details">
                            <h4>${crypto.name}</h4>
                            <div class="crypto-symbol">${crypto.symbol}</div>
                            <div class="crypto-amount">${crypto.amount.toFixed(4)} ${crypto.symbol}</div>
                        </div>
                    </div>
                    <div class="crypto-value">
                        <div class="current-value">$${values.currentValue.toLocaleString()}</div>
                        <div class="profit-loss ${values.profit >= 0 ? 'profit' : 'loss'}">
                            ${values.profit >= 0 ? '+' : ''}$${Math.abs(values.profit).toFixed(2)} 
                            (${values.profitPercentage >= 0 ? '+' : ''}${values.profitPercentage.toFixed(2)}%)
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    function renderCryptoList() {
        if (cryptos.length === 0) {
            elements.cryptoList.innerHTML = `
                <div class="empty-portfolio" style="margin: 40px 0">
                    <i class="fas fa-coins"></i>
                    <p>Nuk keni asnjë kriptomonedhë në portofol</p>
                    <button class="btn btn-primary" id="add-from-list-btn">
                        <i class="fas fa-plus"></i> Shto Kriptomonedhë të Re
                    </button>
                </div>
            `;
            
            document.getElementById('add-from-list-btn')?.addEventListener('click', () => {
                document.getElementById('add-crypto-btn').click();
            });
            return;
        }
        
        let filteredCryptos = [...cryptos];
        
        const searchTerm = elements.searchInput.value.toLowerCase();
        if (searchTerm) {
            filteredCryptos = filteredCryptos.filter(crypto => 
                crypto.name.toLowerCase().includes(searchTerm) || 
                crypto.symbol.toLowerCase().includes(searchTerm)
            );
        }
        
        const sortBy = elements.sortSelect.value;
        filteredCryptos.sort((a, b) => {
            const aValues = calculateCryptoValue(a);
            const bValues = calculateCryptoValue(b);
            
            switch(sortBy) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'value':
                    return bValues.currentValue - aValues.currentValue;
                case 'profit':
                    return bValues.profit - aValues.profit;
                default:
                    return 0;
            }
        });
        
        elements.cryptoList.innerHTML = filteredCryptos.map(crypto => {
            const values = calculateCryptoValue(crypto);
            
            return `
                <div class="crypto-item" data-id="${crypto.id}">
                    <div class="crypto-info">
                        <div class="crypto-icon" style="background: linear-gradient(135deg, ${getRandomColor()})">
                            ${crypto.symbol.charAt(0)}
                        </div>
                        <div class="crypto-details">
                            <h4>${crypto.name}</h4>
                            <div class="crypto-symbol">${crypto.symbol}</div>
                            <div class="crypto-amount">${crypto.amount.toFixed(4)} ${crypto.symbol}</div>
                        </div>
                    </div>
                    <div class="crypto-value">
                        <div class="current-value">$${values.currentValue.toLocaleString()}</div>
                        <div class="profit-loss ${values.profit >= 0 ? 'profit' : 'loss'}">
                            ${values.profit >= 0 ? '+' : ''}$${Math.abs(values.profit).toFixed(2)} 
                            (${values.profitPercentage >= 0 ? '+' : ''}${values.profitPercentage.toFixed(2)}%)
                        </div>
                    </div>
                    <div class="crypto-actions">
                        <button class="action-btn edit-btn" title="Ndrysho">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete-btn" title="Fshi">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const cryptoItem = this.closest('.crypto-item');
                const cryptoId = cryptoItem.dataset.id;
                openEditModal(cryptoId);
            });
        });
        
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const cryptoItem = this.closest('.crypto-item');
                const cryptoId = cryptoItem.dataset.id;
                deleteCrypto(cryptoId);
            });
        });
    }
    
    function getRandomColor() {
        const colors = [
            '#f7931a, #f0b90b',
            '#627eea, #8b5cf6',
            '#00d395, #00ffa3',
            '#ff6b6b, #ffa8a8',
            '#29c4ff, #a855f7',
            '#10b981, #0ea5e9',
            '#f59e0b, #f97316'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    function updateUI() {
        const totals = calculateTotals();
        
        elements.totalBalance.textContent = `$${totals.totalValue.toLocaleString()}`;
        elements.totalValue.textContent = `$${totals.totalValue.toLocaleString()}`;
        elements.cryptoCount.textContent = cryptos.length;
        elements.profitLoss.textContent = `$${totals.totalProfit >= 0 ? '+' : ''}${totals.totalProfit.toFixed(2)}`;
        elements.profitLoss.className = totals.totalProfit >= 0 ? 'profit' : 'loss';
        
        elements.totalValue.style.background = totals.totalProfit >= 0 
            ? 'linear-gradient(90deg, #10b981, #0ea5e9)'
            : 'linear-gradient(90deg, #ef4444, #f59e0b)';
        
        elements.totalValue.style.webkitBackgroundClip = 'text';
        elements.totalValue.style.backgroundClip = 'text';
    }
    
    function openAddModal() {
        document.getElementById('add-modal').classList.add('active');
        document.getElementById('crypto-price').addEventListener('input', updateCurrentPriceDisplay);
        updateCurrentPriceDisplay();
    }
    
    function openEditModal(id) {
        const crypto = cryptos.find(c => c.id === id);
        if (!crypto) return;
        
        currentEditId = id;
        
        document.getElementById('edit-crypto-name').value = crypto.name;
        document.getElementById('edit-crypto-symbol').value = crypto.symbol;
        document.getElementById('edit-crypto-amount').value = crypto.amount;
        document.getElementById('edit-crypto-price').value = crypto.buyPrice;
        
        document.getElementById('edit-modal').classList.add('active');
    }
    
    function updateCurrentPriceDisplay() {
        const buyPrice = parseFloat(document.getElementById('crypto-price').value) || 0;
        const currentPrice = generateCurrentPrice(buyPrice);
        document.getElementById('current-price-display').textContent = currentPrice.toFixed(2);
    }
    
    function createParticles() {
        const particlesContainer = document.getElementById('particles');
        if (!particlesContainer) return;
        
        particlesContainer.innerHTML = '';
        
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.style.position = 'absolute';
            particle.style.width = Math.random() * 4 + 1 + 'px';
            particle.style.height = particle.style.width;
            particle.style.background = 'rgba(41, 196, 255, 0.3)';
            particle.style.borderRadius = '50%';
            particle.style.top = Math.random() * 100 + '%';
            particle.style.left = Math.random() * 100 + '%';
            
            particle.animate(
                [
                    { transform: 'translateY(0px) translateX(0px)' },
                    { transform: `translateY(${Math.random() * 50 - 25}px) translateX(${Math.random() * 50 - 25}px)` }
                ],
                {
                    duration: Math.random() * 4000 + 2000,
                    iterations: Infinity,
                    direction: 'alternate',
                    easing: 'ease-in-out'
                }
            );
            
            particlesContainer.appendChild(particle);
        }
    }
    
    function setupEventListeners() {
        elements.homeLink.addEventListener('click', (e) => {
            e.preventDefault();
            elements.homeLink.classList.add('active');
            elements.cryptoLink.classList.remove('active');
            elements.homePage.classList.add('active');
            elements.cryptoPage.classList.remove('active');
        });
        
        elements.cryptoLink.addEventListener('click', (e) => {
            e.preventDefault();
            elements.cryptoLink.classList.add('active');
            elements.homeLink.classList.remove('active');
            elements.cryptoPage.classList.add('active');
            elements.homePage.classList.remove('active');
            renderCryptoList();
        });
        
        document.getElementById('add-crypto-btn').addEventListener('click', openAddModal);
        
        document.getElementById('reset-btn').addEventListener('click', () => {
            if (confirm('A jeni i sigurt që dëshironi të fshini të gjitha të dhënat? Kjo veprim nuk mund të zhbëhet!')) {
                localStorage.removeItem('pogaFinanceData');
                localStorage.removeItem('pogaLastUpdate');
                initStorage();
                loadCryptos();
                showNotification('Të gjitha të dhënat u fshinë!', 'success');
            }
        });
        
        elements.searchInput.addEventListener('input', renderCryptoList);
        elements.sortSelect.addEventListener('change', renderCryptoList);
        
        document.getElementById('save-crypto-btn').addEventListener('click', () => {
            const name = document.getElementById('crypto-name').value.trim();
            const symbol = document.getElementById('crypto-symbol').value.trim().toUpperCase();
            const amount = document.getElementById('crypto-amount').value;
            const price = document.getElementById('crypto-price').value;
            
            if (!name || !symbol || !amount || !price) {
                showNotification('Ju lutem plotësoni të gjitha fushat!', 'error');
                return;
            }
            
            addCrypto(name, symbol, amount, price);
            
            document.getElementById('add-modal').classList.remove('active');
            document.getElementById('crypto-name').value = '';
            document.getElementById('crypto-symbol').value = '';
            document.getElementById('crypto-amount').value = '';
            document.getElementById('crypto-price').value = '';
        });
        
        document.getElementById('update-crypto-btn').addEventListener('click', () => {
            const name = document.getElementById('edit-crypto-name').value.trim();
            const symbol = document.getElementById('edit-crypto-symbol').value.trim().toUpperCase();
            const amount = document.getElementById('edit-crypto-amount').value;
            const price = document.getElementById('edit-crypto-price').value;
            
            if (!name || !symbol || !amount || !price) {
                showNotification('Ju lutem plotësoni të gjitha fushat!', 'error');
                return;
            }
            
            updateCrypto(currentEditId, name, symbol, amount, price);
            document.getElementById('edit-modal').classList.remove('active');
            currentEditId = null;
        });
        
        document.getElementById('delete-crypto-btn').addEventListener('click', () => {
            if (currentEditId) {
                deleteCrypto(currentEditId);
                document.getElementById('edit-modal').classList.remove('active');
                currentEditId = null;
            }
        });
        
        document.querySelectorAll('.modal-close, .edit-close').forEach(btn => {
            btn.addEventListener('click', function() {
                this.closest('.modal').classList.remove('active');
                currentEditId = null;
            });
        });
        
        document.querySelectorAll('#cancel-btn, #edit-cancel-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                this.closest('.modal').classList.remove('active');
                currentEditId = null;
            });
        });
        
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', function(e) {
                if (e.target === this) {
                    this.classList.remove('active');
                    currentEditId = null;
                }
            });
        });
    }
    
    function simulatePriceUpdates() {
        setInterval(() => {
            const symbols = Object.keys(currentPrices);
            symbols.forEach(symbol => {
                const oldPrice = currentPrices[symbol];
                const change = (Math.random() - 0.5) * 0.05;
                currentPrices[symbol] = oldPrice * (1 + change);
            });
            
            if (cryptos.length > 0) {
                updateUI();
                renderPortfolio();
                renderCryptoList();
            }
        }, 15000);
    }
    
    function init() {
        initStorage();
        loadCryptos();
        setupEventListeners();
        createParticles();
        simulatePriceUpdates();
        
        showNotification('Mirë se vini në Poga Finance! Të dhënat tuaja ruhen lokalisht.', 'success');
    }
    
    init();
});
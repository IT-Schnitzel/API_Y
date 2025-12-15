class CatChooser {
    constructor() {
        this.cats = [{}, {}];
        this.currentCatIndex = 0;
        this.totalVotes = 0;
        this.useMockApi = true; // По умолчанию используем Mock API

        this.initializeElements();
        this.bindEvents();
        this.loadInitialCats();
        this.updateApiBadge();
    }

    initializeElements() {
        // Элементы котиков
        this.catCards = [
            document.getElementById('catCard1'),
            document.getElementById('catCard2')
        ];
        this.catImages = [
            document.getElementById('catImage1'),
            document.getElementById('catImage2')
        ];
        this.voteCounts = [
            document.getElementById('voteCount1'),
            document.getElementById('voteCount2')
        ];

        // Кнопки
        this.voteButtons = document.querySelectorAll('.vote-btn');
        this.refreshBothBtn = document.getElementById('refreshBothBtn');
        this.showStatsBtn = document.getElementById('showStatsBtn');
        this.showRulesBtn = document.getElementById('showRulesBtn');
        this.switchApiBtn = document.getElementById('switchApiBtn');
        this.mockApiInfoBtn = document.getElementById('mockApiInfoBtn');

        // Модальные окна
        this.statsModal = document.getElementById('statsModal');
        this.rulesModal = document.getElementById('rulesModal');
        this.mockApiInfoModal = document.getElementById('mockApiInfoModal');

        // Кнопки закрытия модальных окон
        this.closeStatsBtn = document.getElementById('closeStatsBtn');
        this.closeRulesBtn = document.getElementById('closeRulesBtn');
        this.closeMockInfoBtn = document.getElementById('closeMockInfoBtn');

        // Другие элементы
        this.loadingSection = document.getElementById('loadingSection');
        this.totalVotesElement = document.getElementById('totalVotes');
        this.catsContainer = document.getElementById('catsContainer');
        this.topCatsList = document.getElementById('topCatsList');
        this.apiBadge = document.getElementById('apiBadge');
        this.currentSourceElement = document.getElementById('currentSource');
    }

    bindEvents() {
        // Голосование по кнопкам
        this.voteButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const catIndex = parseInt(e.target.getAttribute('data-cat-index')) - 1;
                this.voteForCat(catIndex);
            });
        });

        // Голосование по картинкам
        this.catImages.forEach((img, index) => {
            img.addEventListener('click', () => {
                this.voteForCat(index);
            });
        });

        // Обновление обоих котиков
        this.refreshBothBtn.addEventListener('click', () => {
            this.loadNewCats();
        });

        // Статистика
        this.showStatsBtn.addEventListener('click', () => {
            this.showStats();
        });

        this.closeStatsBtn.addEventListener('click', () => {
            this.statsModal.style.display = 'none';
        });

        // Правила
        this.showRulesBtn.addEventListener('click', () => {
            this.rulesModal.style.display = 'block';
        });

        this.closeRulesBtn.addEventListener('click', () => {
            this.rulesModal.style.display = 'none';
        });

        // Переключение API
        this.switchApiBtn.addEventListener('click', () => {
            this.switchApiSource();
        });

        // Информация о Mock API
        this.mockApiInfoBtn.addEventListener('click', () => {
            this.showMockApiInfo();
        });

        this.closeMockInfoBtn.addEventListener('click', () => {
            this.mockApiInfoModal.style.display = 'none';
        });

        // Закрытие модальных окон по клику вне их
        window.addEventListener('click', (e) => {
            if (e.target === this.statsModal) {
                this.statsModal.style.display = 'none';
            }
            if (e.target === this.rulesModal) {
                this.rulesModal.style.display = 'none';
            }
            if (e.target === this.mockApiInfoModal) {
                this.mockApiInfoModal.style.display = 'none';
            }
        });

        // Обработка клавиши ESC для закрытия модальных окон
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.statsModal.style.display = 'none';
                this.rulesModal.style.display = 'none';
                this.mockApiInfoModal.style.display = 'none';
            }
        });
    }

    async loadInitialCats() {
        this.showLoading();

        try {
            const response = await fetch('/api/cats');
            const data = await response.json();

            if (data.success) {
                this.cats = data.cats;
                this.displayCats();
                this.updateStats();

                // Обновляем информацию об источнике данных
                if (data.source) {
                    this.useMockApi = data.source === 'mock_api';
                    this.updateApiBadge();
                }
            } else {
                this.showError('Ошибка при загрузке котиков: ' + data.error);
            }
        } catch (error) {
            this.showError('Ошибка сети: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }

    async loadNewCats() {
        this.showLoading();

        try {
            const response = await fetch('/api/cats');
            const data = await response.json();

            if (data.success) {
                this.cats = data.cats;
                this.displayCats();
            } else {
                this.showError('Ошибка при загрузке котиков: ' + data.error);
            }
        } catch (error) {
            this.showError('Ошибка сети: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }

    async voteForCat(selectedIndex) {
        const selectedCat = this.cats[selectedIndex];
        const otherIndex = selectedIndex === 0 ? 1 : 0;

        if (!selectedCat || !selectedCat.id) {
            this.showError('Ошибка: данные котика не загружены');
            return;
        }

        // Визуальная обратная связь
        this.catCards[selectedIndex].style.transform = 'scale(1.05)';
        this.catCards[selectedIndex].style.boxShadow = '0 20px 50px rgba(255, 107, 107, 0.4)';

        setTimeout(() => {
            this.catCards[selectedIndex].style.transform = '';
            this.catCards[selectedIndex].style.boxShadow = '';
        }, 500);

        // Отправляем голос
        try {
            const response = await fetch('/api/vote', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ cat_id: selectedCat.id })
            });

            const data = await response.json();

            if (data.success) {
                // Обновляем счетчик голосов для выбранного котика
                selectedCat.votes = data.new_votes;
                this.voteCounts[selectedIndex].textContent = this.formatVotes(selectedCat.votes);

                // Загружаем нового котика для другого слота
                await this.loadNewCatForSlot(otherIndex);

                // Обновляем общую статистику
                this.updateStats();

                // Показываем уведомление об успешном голосовании
                this.showNotification(`Вы выбрали котика! 🎉`);
            } else {
                this.showError('Ошибка при голосовании: ' + data.error);
            }
        } catch (error) {
            console.error('Ошибка при голосовании:', error);
            this.showError('Ошибка сети при голосовании');
        }
    }

    async loadNewCatForSlot(slotIndex) {
        try {
            const response = await fetch('/api/new-cat');
            const data = await response.json();

            if (data.success) {
                this.cats[slotIndex] = data.cat;
                this.displayCat(slotIndex);
            } else {
                console.error('Ошибка при загрузке нового котика:', data.error);
                this.showError('Не удалось загрузить нового котика');
            }
        } catch (error) {
            console.error('Ошибка сети:', error);
            this.showError('Ошибка сети при загрузке нового котика');
        }
    }

    displayCats() {
        this.displayCat(0);
        this.displayCat(1);
        this.catsContainer.style.display = 'block';
    }

    displayCat(index) {
        const cat = this.cats[index];
        if (cat && cat.url) {
            const img = this.catImages[index];

            // Добавляем обработчики для отладки
            img.onload = () => {
                console.log(`Изображение котика ${index + 1} загружено:`, cat.url);
            };

            img.onerror = () => {
                console.error(`Ошибка загрузки изображения котика ${index + 1}:`, cat.url);
                this.showError(`Не удалось загрузить изображение котика ${index + 1}`);
            };

            img.src = cat.url;
            img.alt = `Котик ${cat.id}`;

            this.voteCounts[index].textContent = this.formatVotes(cat.votes);

            // Анимация появления
            this.catCards[index].style.opacity = '0';
            this.catCards[index].style.transform = 'translateY(20px)';

            setTimeout(() => {
                this.catCards[index].style.opacity = '1';
                this.catCards[index].style.transform = 'translateY(0)';
            }, 100);
        } else {
            console.error('Нет данных для котика с индексом:', index);
        }
    }

    async updateStats() {
        try {
            const response = await fetch('/api/stats');
            const data = await response.json();

            if (data.success) {
                if (data.source === 'mock_api' && data.statistics) {
                    // Для Mock API
                    this.totalVotes = data.statistics.total_votes;
                    this.totalVotesElement.textContent = this.totalVotes;
                } else {
                    // Для реального API
                    this.totalVotes = data.total_votes;
                    this.totalVotesElement.textContent = this.totalVotes;
                }
            }
        } catch (error) {
            console.error('Ошибка при загрузке статистики:', error);
        }
    }

    async showStats() {
        try {
            const response = await fetch('/api/stats');
            const data = await response.json();

            if (data.success) {
                this.topCatsList.innerHTML = '';

                let topCats = [];
                if (data.source === 'mock_api' && data.statistics) {
                    // Для Mock API
                    topCats = data.statistics.top_cats || [];
                    this.totalVotesElement.textContent = data.statistics.total_votes;

                    // Добавляем дополнительную информацию для Mock API
                    const extraInfo = document.createElement('div');
                    extraInfo.className = 'stats-extra-info';
                    extraInfo.innerHTML = `
                        <div class="stats-summary">
                            <p><strong>Всего котиков в базе:</strong> ${data.statistics.total_cats_available || 'N/A'}</p>
                            <p><strong>Самый популярный:</strong> ${data.statistics.most_popular_cat ? `Котик ${data.statistics.most_popular_cat}` : 'N/A'}</p>
                            <p><strong>Голосов у лидера:</strong> ${data.statistics.most_popular_votes || 0}</p>
                        </div>
                    `;
                    this.topCatsList.appendChild(extraInfo);
                } else {
                    // Для реального API
                    topCats = data.top_cats || [];
                }

                if (topCats.length > 0) {
                    topCats.forEach((cat, index) => {
                        const catItem = document.createElement('div');
                        catItem.className = 'top-cat-item';

                        const catName = cat.breed ? `Котик ${cat.id.slice(0, 6)}... (${cat.breed})` : `Котик ${cat.id.slice(0, 8)}...`;

                        catItem.innerHTML = `
                            <div>
                                <span class="top-cat-rank">${index + 1}.</span>
                                <span class="top-cat-id">${catName}</span>
                            </div>
                            <div class="top-cat-votes">${cat.votes} голосов</div>
                        `;
                        this.topCatsList.appendChild(catItem);
                    });
                } else {
                    const noCatsMessage = document.createElement('div');
                    noCatsMessage.className = 'no-cats-message';
                    noCatsMessage.innerHTML = '<p>Пока нет голосов. Будьте первым!</p>';
                    this.topCatsList.appendChild(noCatsMessage);
                }

                this.statsModal.style.display = 'block';
            } else {
                this.showError('Ошибка при загрузке статистики: ' + data.error);
            }
        } catch (error) {
            console.error('Ошибка при загрузке статистики:', error);
            this.showError('Ошибка сети при загрузке статистики');
        }
    }

    async switchApiSource() {
        try {
            this.showLoading();

            const response = await fetch('/api/switch-source', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ use_mock: !this.useMockApi })
            });

            const data = await response.json();

            if (data.success) {
                this.useMockApi = data.use_mock;
                this.updateApiBadge();

                // Обновляем кнопку
                this.switchApiBtn.innerHTML = this.useMockApi ?
                    '🌐 Переключить на Real API' :
                    '🔧 Переключить на Mock API';

                // Обновляем футер
                this.currentSourceElement.textContent = this.useMockApi ? 'Mock API' : 'Real API';

                // Перезагружаем котиков с новым источником
                await this.loadNewCats();

                this.showNotification(`Переключено на ${this.useMockApi ? 'Mock' : 'Real'} API! 🔄`);
            } else {
                this.showError('Ошибка при переключении API: ' + data.error);
            }
        } catch (error) {
            console.error('Ошибка при переключении API:', error);
            this.showError('Ошибка сети при переключении API');
        } finally {
            this.hideLoading();
        }
    }

    async showMockApiInfo() {
        try {
            const response = await fetch('/mock/api/info');
            const data = await response.json();

            if (data.success) {
                // Можно добавить дополнительную информацию в модальное окно
                console.log('Mock API Info:', data.api_info);
            }

            // Показываем модальное окно с информацией
            this.mockApiInfoModal.style.display = 'block';
        } catch (error) {
            console.error('Ошибка при загрузке информации о Mock API:', error);
            this.showError('Ошибка при загрузке информации о Mock API');
        }
    }

    updateApiBadge() {
        if (this.apiBadge) {
            this.apiBadge.textContent = this.useMockApi ? '🔧 Mock API' : '🌐 Real API';
            this.apiBadge.style.background = this.useMockApi ?
                'linear-gradient(135deg, #48bb78 0%, #38a169 100%)' :
                'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        }
    }

    formatVotes(votes) {
        if (votes === 0) return 'Пока нет голосов';
        if (votes === 1) return '1 голос';
        if (votes < 5) return `${votes} голоса`;
        return `${votes} голосов`;
    }

    showLoading() {
        this.loadingSection.style.display = 'block';
        this.catsContainer.style.display = 'none';

        // Блокируем кнопки на время загрузки
        this.setButtonsState(true);
    }

    hideLoading() {
        this.loadingSection.style.display = 'none';
        this.catsContainer.style.display = 'block';

        // Разблокируем кнопки
        this.setButtonsState(false);
    }

    setButtonsState(disabled) {
        const buttons = [
            this.refreshBothBtn,
            this.showStatsBtn,
            this.showRulesBtn,
            this.switchApiBtn,
            this.mockApiInfoBtn,
            ...this.voteButtons
        ];

        buttons.forEach(btn => {
            if (btn) {
                btn.disabled = disabled;
                btn.style.opacity = disabled ? '0.6' : '1';
                btn.style.cursor = disabled ? 'not-allowed' : 'pointer';
            }
        });
    }

    showError(message) {
        // Создаем уведомление об ошибке
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-notification';
        errorDiv.innerHTML = `
            <div class="error-content">
                <span class="error-icon">⚠️</span>
                <span class="error-message">${message}</span>
                <button class="error-close">&times;</button>
            </div>
        `;

        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #fed7d7;
            border: 1px solid #feb2b2;
            border-radius: 8px;
            padding: 15px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            z-index: 10000;
            max-width: 400px;
        `;

        const errorContent = errorDiv.querySelector('.error-content');
        errorContent.style.cssText = `
            display: flex;
            align-items: center;
            gap: 10px;
        `;

        const closeBtn = errorDiv.querySelector('.error-close');
        closeBtn.style.cssText = `
            background: none;
            border: none;
            font-size: 18px;
            cursor: pointer;
            padding: 0;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
        `;

        closeBtn.addEventListener('click', () => {
            document.body.removeChild(errorDiv);
        });

        // Автоматическое удаление через 5 секунд
        setTimeout(() => {
            if (document.body.contains(errorDiv)) {
                document.body.removeChild(errorDiv);
            }
        }, 5000);

        document.body.appendChild(errorDiv);
    }

    showNotification(message) {
        // Создаем уведомление об успехе
        const notificationDiv = document.createElement('div');
        notificationDiv.className = 'success-notification';
        notificationDiv.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">✅</span>
                <span class="notification-message">${message}</span>
            </div>
        `;

        notificationDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #c6f6d5;
            border: 1px solid #9ae6b4;
            border-radius: 8px;
            padding: 15px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            z-index: 10000;
            max-width: 300px;
        `;

        const notificationContent = notificationDiv.querySelector('.notification-content');
        notificationContent.style.cssText = `
            display: flex;
            align-items: center;
            gap: 10px;
        `;

        // Автоматическое удаление через 3 секунды
        setTimeout(() => {
            if (document.body.contains(notificationDiv)) {
                document.body.removeChild(notificationDiv);
            }
        }, 3000);

        document.body.appendChild(notificationDiv);
    }

    // Метод для сброса данных (для тестирования)
    async resetData() {
        try {
            const response = await fetch('/mock/api/reset', {
                method: 'POST'
            });

            const data = await response.json();

            if (data.success) {
                this.showNotification('Данные успешно сброшены! 🔄');
                this.loadNewCats();
                this.updateStats();
            }
        } catch (error) {
            console.error('Ошибка при сбросе данных:', error);
        }
    }
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    const app = new CatChooser();

    // Добавляем глобальные функции для отладки
    window.catApp = app;

    // Добавляем обработчик для клавиши R (reset) для тестирования
    document.addEventListener('keydown', (e) => {
        if (e.key === 'r' && e.ctrlKey) {
            e.preventDefault();
            if (confirm('Сбросить все данные? (только для тестирования)')) {
                app.resetData();
            }
        }
    });

    console.log('🐱 Cat Chooser App инициализирован!');
    console.log('Доступные команды:');
    console.log('- window.catApp - доступ к экземпляру приложения');
    console.log('- Ctrl+R - сброс данных (только для Mock API)');
});
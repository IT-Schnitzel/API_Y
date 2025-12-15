from flask import Flask, render_template, request, jsonify, session
from cat_api import CatAPI
from config import Config
from mock_api import mock_bp  # Импортируем mock API
import random

app = Flask(__name__)
app.config.from_object(Config)

# Регистрируем mock API Blueprint
app.register_blueprint(mock_bp)

cat_api = CatAPI()

# Хранилище для голосов (в реальном приложении используйте БД)
cat_votes = {}

# Переменная для выбора источника данных
USE_MOCK_API = True  # Переключение между реальным и mock API


@app.route('/')
def index():
    """Главная страница"""
    # Инициализируем сессию если нужно
    if 'user_id' not in session:
        session['user_id'] = f'user_{random.randint(10000, 99999)}'

    return render_template('index.html', use_mock_api=USE_MOCK_API)


@app.route('/api/cats', methods=['GET'])
def get_cats():
    """API endpoint для получения двух случайных котиков"""
    if USE_MOCK_API:
        # Перенаправляем запрос в mock API
        from mock_api import get_mock_cats
        return get_mock_cats()

    try:
        cats = cat_api.get_random_cats(2)

        # Добавляем информацию о голосах
        for cat in cats:
            cat_id = cat['id']
            cat['votes'] = cat_votes.get(cat_id, 0)

        return jsonify({
            'success': True,
            'cats': cats,
            'source': 'real_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Ошибка при загрузке котиков: {str(e)}',
            'source': 'real_api'
        }), 500


@app.route('/api/vote', methods=['POST'])
def vote_cat():
    """API endpoint для голосования за котика"""
    if USE_MOCK_API:
        # Перенаправляем запрос в mock API
        from mock_api import mock_vote_cat
        return mock_vote_cat()

    try:
        data = request.get_json()

        if not data or 'cat_id' not in data:
            return jsonify({
                'success': False,
                'error': 'Не указан ID котика',
                'source': 'real_api'
            }), 400

        cat_id = data['cat_id']

        # Увеличиваем счетчик голосов
        cat_votes[cat_id] = cat_votes.get(cat_id, 0) + 1

        return jsonify({
            'success': True,
            'cat_id': cat_id,
            'new_votes': cat_votes[cat_id],
            'source': 'real_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Ошибка при голосовании: {str(e)}',
            'source': 'real_api'
        }), 500


@app.route('/api/new-cat', methods=['GET'])
def get_new_cat():
    """API endpoint для получения нового котика"""
    if USE_MOCK_API:
        # Перенаправляем запрос в mock API
        from mock_api import get_mock_new_cat
        return get_mock_new_cat()

    try:
        new_cat = cat_api.get_single_cat()

        if new_cat:
            # Добавляем информацию о голосах
            new_cat['votes'] = cat_votes.get(new_cat['id'], 0)

            return jsonify({
                'success': True,
                'cat': new_cat,
                'source': 'real_api'
            })
        else:
            return jsonify({
                'success': False,
                'error': 'Не удалось загрузить нового котика',
                'source': 'real_api'
            }), 500

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Ошибка при загрузке котика: {str(e)}',
            'source': 'real_api'
        }), 500


@app.route('/api/stats', methods=['GET'])
def get_stats():
    """API endpoint для получения статистики"""
    if USE_MOCK_API:
        # Перенаправляем запрос в mock API
        from mock_api import get_mock_stats
        return get_mock_stats()

    total_votes = sum(cat_votes.values())
    top_cats = sorted(cat_votes.items(), key=lambda x: x[1], reverse=True)[:5]

    return jsonify({
        'success': True,
        'total_votes': total_votes,
        'top_cats': [{'id': cat_id, 'votes': votes} for cat_id, votes in top_cats],
        'source': 'real_api'
    })


@app.route('/api/switch-source', methods=['POST'])
def switch_api_source():
    """Endpoint для переключения между реальным и mock API"""
    global USE_MOCK_API
    data = request.get_json()

    if data and 'use_mock' in data:
        USE_MOCK_API = data['use_mock']

        return jsonify({
            'success': True,
            'message': f'Переключено на {"mock" if USE_MOCK_API else "real"} API',
            'use_mock': USE_MOCK_API
        })

    return jsonify({
        'success': False,
        'error': 'Не указан параметр use_mock'
    }), 400


@app.route('/api/current-source', methods=['GET'])
def get_current_source():
    """Endpoint для получения текущего источника данных"""
    return jsonify({
        'success': True,
        'use_mock': USE_MOCK_API,
        'source': 'mock' if USE_MOCK_API else 'real'
    })


@app.errorhandler(404)
def not_found(error):
    return jsonify({'success': False, 'error': 'Страница не найдена'}), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({'success': False, 'error': 'Внутренняя ошибка сервера'}), 500


if __name__ == '__main__':
    app.run(
        host=Config.HOST,
        port=Config.PORT,
        debug=Config.DEBUG
    )
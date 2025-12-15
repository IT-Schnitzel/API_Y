import json
import random
from datetime import datetime
from flask import Blueprint, request, jsonify

# Создаем Blueprint для mock API
mock_bp = Blueprint('mock_api', __name__)

# Mock данные для котиков
MOCK_CATS = [
    {
        "id": "mock_1",
        "url": "https://cdn2.thecatapi.com/images/0XYvRd7oD.jpg",
        "width": 500,
        "height": 333,
        "breed": "Персидский",
        "description": "Пушистый персидский котик"
    },
    {
        "id": "mock_2",
        "url": "https://cdn2.thecatapi.com/images/9u1.jpg",
        "width": 500,
        "height": 375,
        "breed": "Британский",
        "description": "Серый британский котик"
    },
    {
        "id": "mock_3",
        "url": "https://cdn2.thecatapi.com/images/a3b.jpg",
        "width": 500,
        "height": 334,
        "breed": "Сиамский",
        "description": "Элегантный сиамский котик"
    },
    {
        "id": "mock_4",
        "url": "https://cdn2.thecatapi.com/images/bti.jpg",
        "width": 500,
        "height": 332,
        "breed": "Мейн-кун",
        "description": "Большой мейн-кун"
    },
    {
        "id": "mock_5",
        "url": "https://cdn2.thecatapi.com/images/cja.jpg",
        "width": 500,
        "height": 334,
        "breed": "Сфинкс",
        "description": "Лысый котик сфинкс"
    }
]

# Хранилище для mock данных
mock_cat_votes = {}
mock_sessions = {}
mock_statistics = {
    'total_votes': 0,
    'unique_voters': 0,
    'most_popular_cat': None,
    'vote_history': []
}


@mock_bp.route('/mock/api/cats', methods=['GET'])
def get_mock_cats():
    """Mock endpoint для получения двух случайных котиков"""
    try:
        count = request.args.get('count', 2, type=int)

        # Выбираем случайных котиков
        selected_cats = random.sample(MOCK_CATS, min(count, len(MOCK_CATS)))

        # Добавляем информацию о голосах
        for cat in selected_cats:
            cat['votes'] = mock_cat_votes.get(cat['id'], 0)
            # Убираем служебные поля для ответа
            response_cat = cat.copy()
            if 'description' in response_cat:
                del response_cat['description']

        # Логируем запрос
        mock_statistics['vote_history'].append({
            'timestamp': datetime.now().isoformat(),
            'action': 'get_cats',
            'count': len(selected_cats)
        })

        return jsonify({
            'success': True,
            'cats': selected_cats,
            'source': 'mock_api',
            'total_available': len(MOCK_CATS)
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Mock API error: {str(e)}',
            'source': 'mock_api'
        }), 500


@mock_bp.route('/mock/api/vote', methods=['POST'])
def mock_vote_cat():
    """Mock endpoint для голосования за котика"""
    try:
        data = request.get_json()

        if not data or 'cat_id' not in data:
            return jsonify({
                'success': False,
                'error': 'Не указан ID котика',
                'source': 'mock_api'
            }), 400

        cat_id = data['cat_id']

        # Проверяем существование котика
        cat_exists = any(cat['id'] == cat_id for cat in MOCK_CATS)
        if not cat_exists:
            return jsonify({
                'success': False,
                'error': f'Котик с ID {cat_id} не найден',
                'source': 'mock_api'
            }), 404

        # Увеличиваем счетчик голосов
        mock_cat_votes[cat_id] = mock_cat_votes.get(cat_id, 0) + 1
        mock_statistics['total_votes'] += 1

        # Обновляем самого популярного котика
        if (not mock_statistics['most_popular_cat'] or
                mock_cat_votes[cat_id] > mock_cat_votes.get(mock_statistics['most_popular_cat'], 0)):
            mock_statistics['most_popular_cat'] = cat_id

        # Логируем голосование
        mock_statistics['vote_history'].append({
            'timestamp': datetime.now().isoformat(),
            'action': 'vote',
            'cat_id': cat_id,
            'new_votes': mock_cat_votes[cat_id]
        })

        return jsonify({
            'success': True,
            'cat_id': cat_id,
            'new_votes': mock_cat_votes[cat_id],
            'total_votes': mock_statistics['total_votes'],
            'source': 'mock_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Mock API error: {str(e)}',
            'source': 'mock_api'
        }), 500


@mock_bp.route('/mock/api/new-cat', methods=['GET'])
def get_mock_new_cat():
    """Mock endpoint для получения одного нового котика"""
    try:
        # Выбираем случайного котика
        new_cat = random.choice(MOCK_CATS)

        # Добавляем информацию о голосах
        new_cat['votes'] = mock_cat_votes.get(new_cat['id'], 0)

        # Создаем копию без служебных полей
        response_cat = new_cat.copy()
        if 'description' in response_cat:
            del response_cat['description']

        # Логируем запрос
        mock_statistics['vote_history'].append({
            'timestamp': datetime.now().isoformat(),
            'action': 'get_new_cat',
            'cat_id': new_cat['id']
        })

        return jsonify({
            'success': True,
            'cat': response_cat,
            'source': 'mock_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Mock API error: {str(e)}',
            'source': 'mock_api'
        }), 500


@mock_bp.route('/mock/api/stats', methods=['GET'])
def get_mock_stats():
    """Mock endpoint для получения статистики"""
    try:
        # Сортируем котиков по голосам
        top_cats = sorted(mock_cat_votes.items(), key=lambda x: x[1], reverse=True)[:10]

        # Форматируем топ котиков
        formatted_top_cats = []
        for cat_id, votes in top_cats:
            cat_info = next((cat for cat in MOCK_CATS if cat['id'] == cat_id), None)
            if cat_info:
                formatted_top_cats.append({
                    'id': cat_id,
                    'votes': votes,
                    'breed': cat_info.get('breed', 'Неизвестно'),
                    'image_url': cat_info['url']
                })

        # Статистика по сессиям
        session_stats = {
            'active_sessions': len(mock_sessions),
            'total_unique_voters': len(set(session.get('user_id') for session in mock_sessions.values()))
        }

        return jsonify({
            'success': True,
            'statistics': {
                'total_votes': mock_statistics['total_votes'],
                'most_popular_cat': mock_statistics['most_popular_cat'],
                'most_popular_votes': mock_cat_votes.get(mock_statistics['most_popular_cat'], 0) if mock_statistics[
                    'most_popular_cat'] else 0,
                'total_cats_available': len(MOCK_CATS),
                'top_cats': formatted_top_cats,
                'session_stats': session_stats,
                'recent_activity': mock_statistics['vote_history'][-10:]  # Последние 10 действий
            },
            'source': 'mock_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Mock API error: {str(e)}',
            'source': 'mock_api'
        }), 500


@mock_bp.route('/mock/api/cats/all', methods=['GET'])
def get_all_mock_cats():
    """Mock endpoint для получения всех доступных котиков"""
    try:
        # Возвращаем всех котиков с информацией о голосах
        cats_with_votes = []
        for cat in MOCK_CATS:
            cat_data = cat.copy()
            cat_data['votes'] = mock_cat_votes.get(cat['id'], 0)
            cats_with_votes.append(cat_data)

        return jsonify({
            'success': True,
            'cats': cats_with_votes,
            'total_count': len(MOCK_CATS),
            'source': 'mock_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Mock API error: {str(e)}',
            'source': 'mock_api'
        }), 500


@mock_bp.route('/mock/api/cats/<cat_id>', methods=['GET'])
def get_mock_cat_by_id(cat_id):
    """Mock endpoint для получения котика по ID"""
    try:
        cat = next((cat for cat in MOCK_CATS if cat['id'] == cat_id), None)

        if not cat:
            return jsonify({
                'success': False,
                'error': f'Котик с ID {cat_id} не найден',
                'source': 'mock_api'
            }), 404

        # Добавляем информацию о голосах
        cat_data = cat.copy()
        cat_data['votes'] = mock_cat_votes.get(cat_id, 0)

        return jsonify({
            'success': True,
            'cat': cat_data,
            'source': 'mock_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Mock API error: {str(e)}',
            'source': 'mock_api'
        }), 500


@mock_bp.route('/mock/api/reset', methods=['POST'])
def reset_mock_data():
    """Mock endpoint для сброса всех данных (только для тестирования)"""
    try:
        global mock_cat_votes, mock_statistics

        mock_cat_votes = {}
        mock_statistics = {
            'total_votes': 0,
            'unique_voters': 0,
            'most_popular_cat': None,
            'vote_history': []
        }

        return jsonify({
            'success': True,
            'message': 'Mock данные успешно сброшены',
            'source': 'mock_api'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Mock API error: {str(e)}',
            'source': 'mock_api'
        }), 500


@mock_bp.route('/mock/api/info', methods=['GET'])
def get_mock_api_info():
    """Mock endpoint для получения информации о API"""
    return jsonify({
        'success': True,
        'api_info': {
            'name': 'Cat Chooser Mock API',
            'version': '1.0.0',
            'description': 'Имитационное REST API для приложения выбора котиков',
            'endpoints': {
                'GET /mock/api/cats': 'Получить случайных котиков',
                'POST /mock/api/vote': 'Проголосовать за котика',
                'GET /mock/api/new-cat': 'Получить одного нового котика',
                'GET /mock/api/stats': 'Получить статистику',
                'GET /mock/api/cats/all': 'Получить всех котиков',
                'GET /mock/api/cats/{id}': 'Получить котика по ID',
                'POST /mock/api/reset': 'Сбросить данные (тестирование)',
                'GET /mock/api/info': 'Информация об API'
            },
            'total_cats': len(MOCK_CATS),
            'features': ['Голосование', 'Статистика', 'Поиск по ID', 'Сброс данных']
        },
        'source': 'mock_api'
    })


import requests
import random
from typing import List, Dict, Optional
from config import Config


class CatAPI:
    """Класс для работы с The Cat API"""

    def __init__(self):
        self.config = Config()
        self.session = requests.Session()
        self.session.headers.update({
            'x-api-key': self.config.CAT_API_KEY,
            'User-Agent': 'CatChooser/1.0'
        })
    def get_random_cats(self, count: int = 2) -> List[Dict]:
        """
        Получить случайных котиков

        Args:
            count: Количество котиков

        Returns:
            List с данными котиков
        """
        try:
            params = {
                'limit': count,
                'mime_types': 'jpg,png',
                'has_breeds': False
            }

            response = self.session.get(
                self.config.CAT_API_URL,
                params=params,
                timeout=10
            )
            response.raise_for_status()
            cats_data = response.json()
            formatted_cats = []
            for i, cat in enumerate(cats_data):
                formatted_cats.append({
                    'id': cat.get('id', f'cat_{i}_{random.randint(1000, 9999)}'),
                    'url': cat['url'],
                    'width': cat.get('width', 500),
                    'height': cat.get('height', 500),
                    'votes': 0
                })

            return formatted_cats

        except Exception as e:
            return self._get_fallback_cats(count)

    def _get_fallback_cats(self, count: int) -> List[Dict]:
        """Заглушки на случай недоступности API"""
        fallback_cats = [
            {
                'id': 'fallback_1',
                'url': 'https://cdn2.thecatapi.com/images/0XYvRd7oD.jpg',
                'width': 500,
                'height': 500,
                'votes': 0
            },
            {
                'id': 'fallback_2',
                'url': 'https://cdn2.thecatapi.com/images/9u1.jpg',
                'width': 500,
                'height': 500,
                'votes': 0
            }
        ]
        return fallback_cats[:count]

    def get_single_cat(self) -> Dict:
        """
        Получить одного случайного котика

        Returns:
            Dict с данными котика
        """
        cats = self.get_random_cats(1)
        return cats[0] if cats else None
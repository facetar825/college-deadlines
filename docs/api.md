# Контракт API

Базовый адрес http://127.0.0.1:3000. Тела запросов и ответов в JSON.

|Поле|Тип|Назначение|
|---|---|---|
|id|integer|Уникальный номер от сервера|
|title|string|Непустое название|
|subject|string|Непустая дисциплина|
|type|string|assignment, test или exam|
|dueAt|string|ISO 8601, например 2027-01-15T10:00:00Z|
|status|string|open или done|

[Три примера](../server/seed.json)

|Метод и путь|Тело запроса|Результат|
|---|---|---|
|GET /events|нет|200 объект с массивом items|
|GET /events/{id}|нет|200 событие или 404|
|POST /events|title, subject, type, dueAt обязательны|201 событие с новым id и статусом open или 400|
|PATCH /events/{id}|dueAt и/или status|200 обновлённое событие, 400 или 404|

Лишние поля запрещены. Ошибки содержат строку error. 400 означает ошибку данных, 404 — отсутствие записи. [Примеры запросов и ответов](testing.md).


### GET /events

Ответ HTTP 200

~~~json
{
  "items": [
    {
      "id": 1,
      "title": "Схема библиотеки",
      "subject": "Базы данных",
      "type": "assignment",
      "dueAt": "2027-01-15T10:00:00Z",
      "status": "open"
    },
    {
      "id": 2,
      "title": "Графы и деревья",
      "subject": "Алгоритмы",
      "type": "test",
      "dueAt": "2027-01-19T09:00:00Z",
      "status": "open"
    },
    {
      "id": 3,
      "title": "Защита проекта",
      "subject": "Веб-разработка",
      "type": "exam",
      "dueAt": "2027-01-22T08:30:00Z",
      "status": "done"
    }
  ]
}
~~~

### GET /events/1

Ответ HTTP 200

~~~json
{
  "id": 1,
  "title": "Схема библиотеки",
  "subject": "Базы данных",
  "type": "assignment",
  "dueAt": "2027-01-15T10:00:00Z",
  "status": "open"
}
~~~

### POST /events

Тело запроса

~~~json
{
  "title": "Курсовая работа",
  "subject": "Программирование",
  "type": "assignment",
  "dueAt": "2027-02-01T10:00:00Z"
}
~~~

Ответ HTTP 201

~~~json
{
  "id": 4,
  "title": "Курсовая работа",
  "subject": "Программирование",
  "type": "assignment",
  "dueAt": "2027-02-01T10:00:00Z",
  "status": "open"
}
~~~

### PATCH /events/4

Тело запроса

~~~json
{
  "status": "done",
  "dueAt": "2027-02-03T11:00:00Z"
}
~~~

Ответ HTTP 200

~~~json
{
  "id": 4,
  "title": "Курсовая работа",
  "subject": "Программирование",
  "type": "assignment",
  "dueAt": "2027-02-03T11:00:00Z",
  "status": "done"
}
~~~

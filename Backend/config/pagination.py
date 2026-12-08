from rest_framework.pagination import PageNumberPagination


class StandardPagination(PageNumberPagination):
    """Pagination commune, avec taille de page pilotable par le client.

    ``?page_size=`` est borné pour éviter les requêtes trop lourdes.
    """

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

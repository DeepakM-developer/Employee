def serializer(object,fields : list[str]):

     object_data : dict = object.__dict__ 
     data = {}
     for field in fields :
          
          data[field] = object_data[field]

     return data
    

def list_serializer(objects : list,fields : list[str]):

    data : list = list()

    for object in objects :
         
        data.append( serializer(object=object, fields=fields) )

    return data


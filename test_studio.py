import tempfile, io, unittest
import app
from pathlib import Path
from PIL import Image
class Studio(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        old=app.DATA
        self.addCleanup(setattr,app,'DATA',old)
        app.DATA=Path(self.temp.name)
        self.c=app.app.test_client()
    def test_all(self):
        self.assertEqual(len(app.catalog),69)
        for path,demo in app.catalog.items():
            with self.subTest(path=path):
                self.assertEqual(self.c.get(path).status_code,200)
                self.assertEqual(self.c.get(demo).status_code,200)
                cfg=dict(to='TestMeera', **{'from':'TestArjun'})
                self.assertTrue(self.c.post('/gifts/preview?page='+path,data=cfg).json.get('ok'))
                self.assertIn(b'TestMeera',self.c.get('/gifts/preview').data)
                url=self.c.post('/local-save?page='+path,json=cfg).json['url']
                self.assertIn(b'TestArjun',self.c.get(url).data)
    def test_photo(self):
        photo=io.BytesIO()
        Image.new('RGB',(50,50),'pink').save(photo,'PNG')
        photo.seek(0)
        res=self.c.post('/gifts/upload-photo',data={'photo':(photo,'test.png')}).json
        path=res['photos'][0]['path']
        with self.c.get(path) as r:self.assertEqual(r.mimetype,'image/webp')
        url=self.c.post('/local-save?page=/gifts/christmas',json={'photos':[path],'to':'Test'}).json['url']
        self.assertIn(path.encode(),self.c.get(url).data)
        self.assertEqual(self.c.post('/gifts/remove-photo',data={'path':path}).json['photos'],[])
    def test_media_isolation(self):
        def upload(tab,kind='photo'):
            photo=io.BytesIO()
            Image.new('RGB',(40,30),'blue').save(photo,'PNG')
            photo.seek(0)
            return self.c.post('/gifts/upload-photo?studio='+tab+'&page=/gifts/north-pole',
                data={'photo':(photo,'test.png'),'kind':kind}).json
        one=upload('first')
        two=upload('second')
        self.assertEqual(len(two['photos']),1)
        self.assertNotEqual(one['path'],two['path'])
        self.assertEqual(upload('first','hero')['photos'],one['photos'])
        restored=self.c.post('/gifts/restore-draft?studio=third&page=/gifts/north-pole',
            data={'photos':app.json.dumps([two['path']])}).json
        self.assertEqual(restored['photos'],two['photos'])
        self.assertEqual(len(upload('third')['photos']),2)
        removed=self.c.post('/gifts/remove-photo?studio=first&page=/gifts/north-pole',
            data={'path':one['path']}).json
        self.assertEqual(removed['photos'],[])
        self.assertEqual(len(upload('second')['photos']),2)
    def test_personalization(self):
        path='/gifts/christmas-magic'
        cfg={'to':'Meera','from':'Arjun','ks_payload':app.json.dumps({'relation':'family','santa':'Winter {{NAME}}'}),
             'studioFields':{'cmSanta':'Winter {{NAME}}'}}
        key=self.c.post('/local-save?page='+path,json=cfg).json['url']
        self.assertIn(b'Winter {{NAME}}',self.c.get(key).data)
        self.assertIn(b'window.localEdit=',self.c.get(path+'?studio=1&edit='+key.split('/')[-1]).data)
        self.assertNotIn(b'studioFields',self.c.get(key).data)
    def test_isolation(self):
        for key in ['first','second']:
            self.c.post('/gifts/preview?studio='+key+'&page=/gifts/birthday/handmade',data={'to':key+'-name'})
        self.assertIn(b'first-name',self.c.get('/gifts/preview?studio=first').data)
        self.assertNotIn(b'second-name',self.c.get('/gifts/preview?studio=first').data)
if __name__=='__main__':unittest.main()
